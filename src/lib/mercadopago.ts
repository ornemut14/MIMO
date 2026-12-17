import "server-only";
import { logError } from "@/lib/monitor";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import { APP_NAME, APP_URL } from "./config";
import { firstChargeDate, periodEndAfterPayment } from "./subscription";

/**
 * Suscripción mensual con Mercado Pago (API de "preapproval": débito automático, como Netflix).
 * El negocio carga su tarjeta una vez y Mercado Pago cobra solo todos los meses.
 * Si cancela (desde el panel o desde su cuenta de Mercado Pago), no se cobra más.
 * Se activa al completar MP_ACCESS_TOKEN y MP_WEBHOOK_SECRET en el .env.
 * Docs: https://www.mercadopago.com.ar/developers/es/docs/subscriptions
 */
const API = "https://api.mercadopago.com";
const token = () => process.env.MP_ACCESS_TOKEN || "";
export const mercadoPagoEnabled = () => !!token();

async function mp<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

type Preapproval = {
  id: string;
  status: "pending" | "authorized" | "paused" | "cancelled";
  init_point: string;
  external_reference: string;
  next_payment_date?: string;
  auto_recurring?: { transaction_amount: number };
};

const getPreapproval = (id: string) => mp<Preapproval>(`/preapproval/${id}`);
const cancelPreapproval = (id: string) => mp<Preapproval>(`/preapproval/${id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });

async function getSub(businessId: number) {
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId));
  return sub;
}

/**
 * Crea el débito automático y devuelve el link donde el negocio carga su tarjeta.
 * Si todavía tiene días de prueba (o un mes pagado), el primer cobro es cuando terminan:
 * cargar la tarjeta antes no le hace perder nada.
 */
export async function createCheckout(businessId: number, payerEmail: string, amount: number, planName: string) {
  const sub = await getSub(businessId);
  if (!sub) throw new Error("Sin suscripción");

  // No dejar débitos viejos sueltos: si hay uno pendiente con el mismo precio se reutiliza; si no, se cancela.
  if (sub.providerRef) {
    const old = await getPreapproval(sub.providerRef).catch(() => null);
    if (old?.status === "authorized") throw new Error("El débito automático ya está activo.");
    if (old?.status === "pending" && old.auto_recurring?.transaction_amount === amount) return old.init_point;
    if (old && old.status !== "cancelled") await cancelPreapproval(old.id).catch(() => null);
  }

  const start = firstChargeDate(sub);
  const p = await mp<Preapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify({
      reason: `${APP_NAME} · plan ${planName}`,
      external_reference: String(businessId),
      payer_email: payerEmail,
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: amount,
        currency_id: "ARS",
        ...(start ? { start_date: start.toISOString() } : {}),
      },
      back_url: `${APP_URL}/negocio/suscripcion?mp=volver`,
      status: "pending",
    }),
  });
  await db.update(subscriptions).set({ providerRef: p.id, updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
  return p.init_point;
}

/**
 * Cambia el monto del débito automático (al pasar de plan). Mercado Pago cobra el nuevo
 * monto desde el próximo mes, sin que el negocio tenga que volver a cargar la tarjeta.
 */
export async function changeAmount(preapprovalId: string, amount: number, planName: string) {
  await mp<Preapproval>(`/preapproval/${preapprovalId}`, {
    method: "PUT",
    body: JSON.stringify({ reason: `${APP_NAME} · plan ${planName}`, auto_recurring: { transaction_amount: amount, currency_id: "ARS" } }),
  });
}

/**
 * El admin cambió los precios: se actualiza el monto de todos los débitos automáticos activos
 * (rige desde el próximo cobro de cada negocio) y el monto guardado de cada suscripción.
 * Devuelve cuántos débitos no se pudieron actualizar en Mercado Pago, para avisar.
 */
export async function syncPrices(prices: Record<"basic" | "featured", number>, planNames: Record<"basic" | "featured", string>) {
  const subs = await db.select().from(subscriptions);
  let failed = 0;
  for (const s of subs) {
    const amount = prices[s.nextPlan];
    if (s.providerRef && s.status === "active" && mercadoPagoEnabled() && Number(s.amount) !== amount) {
      try {
        await changeAmount(s.providerRef, amount, planNames[s.nextPlan]);
      } catch (e) {
        failed++;
        await logError("mercadopago", e, { path: `actualizar monto negocio ${s.businessId}` });
        continue;
      }
    }
    await db.update(subscriptions).set({ amount: String(amount), updatedAt: new Date() }).where(eq(subscriptions.id, s.id));
  }
  return failed;
}

/**
 * Cancela el débito automático: Mercado Pago no vuelve a cobrar.
 * El negocio sigue usando el sistema hasta el final de lo que ya pagó (o de la prueba).
 */
export async function cancelSubscription(businessId: number) {
  const sub = await getSub(businessId);
  if (!sub) return;
  if (sub.providerRef) await cancelPreapproval(sub.providerRef);
  await markCanceled(sub);
}

async function markCanceled(sub: typeof subscriptions.$inferSelect) {
  const trialLeft = sub.trialEndsAt && sub.trialEndsAt > new Date() ? sub.trialEndsAt : null;
  const paidUntil = sub.currentPeriodEnd && trialLeft ? (sub.currentPeriodEnd > trialLeft ? sub.currentPeriodEnd : trialLeft) : (sub.currentPeriodEnd ?? trialLeft);
  await db
    .update(subscriptions)
    .set({ status: "canceled", currentPeriodEnd: paidUntil, updatedAt: new Date() })
    .where(eq(subscriptions.id, sub.id));
}

/** Verifica la firma de los avisos (header x-signature). */
export function validSignature(req: Request, dataId: string) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  const sig = req.headers.get("x-signature");
  if (!secret || !sig) return false;
  const parts = Object.fromEntries(sig.split(",").map((kv) => kv.trim().split("=") as [string, string]));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  return expected.length === parts.v1.length && timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
}

/** Procesa un aviso de Mercado Pago. Es idempotente: repetir el mismo aviso no duplica nada. */
export async function handleNotification(type: string, id: string) {
  if (type === "subscription_preapproval") {
    const p = await getPreapproval(id);
    const sub = await getSub(Number(p.external_reference));
    if (!sub) return;

    // Aviso de un débito que no es el vigente del negocio.
    if (sub.providerRef && sub.providerRef !== p.id) {
      if (p.status !== "authorized") return; // uno viejo: no cambia nada
      const current = await getPreapproval(sub.providerRef).catch(() => null);
      if (current?.status === "authorized") {
        await cancelPreapproval(p.id); // duplicado: se cancela para no cobrar dos veces
        return;
      }
      if (current && current.status !== "cancelled") await cancelPreapproval(current.id).catch(() => null);
    }

    if (p.status === "cancelled") {
      // Lo canceló desde Mercado Pago, desvinculó la tarjeta o MP dejó de reintentar el cobro.
      if (sub.status !== "canceled") await markCanceled(sub);
      return;
    }
    if (p.status === "paused") {
      await db.update(subscriptions).set({ status: "past_due", providerRef: p.id, updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
      return;
    }
    if (p.status === "authorized") {
      // Tarjeta cargada. Si le quedaba prueba o un mes pagado, lo conserva; si no, el primer cobro se hace ya.
      const keep = firstChargeDate(sub);
      await db
        .update(subscriptions)
        .set({
          status: "active",
          providerRef: p.id,
          currentPeriodEnd: sub.status === "active" && sub.currentPeriodEnd ? sub.currentPeriodEnd : (keep ?? new Date()),
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.id, sub.id));
    }
    return;
  }

  if (type === "subscription_authorized_payment") {
    const ap = await mp<{
      id: number;
      preapproval_id: string;
      transaction_amount: number;
      status: string;
      payment?: { id: number; status: string };
    }>(`/authorized_payments/${id}`);
    if (ap.payment?.status !== "approved") return;
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.providerRef, ap.preapproval_id));
    if (!sub) return;
    const ref = `mp:${ap.payment.id}`;
    const [exists] = await db.select({ id: payments.id }).from(payments).where(eq(payments.providerRef, ref));
    if (exists) return;
    const periodEnd = periodEndAfterPayment(sub.currentPeriodEnd, new Date());
    await db.transaction(async (tx) => {
      await tx.insert(payments).values({
        businessId: sub.businessId,
        amount: String(ap.transaction_amount),
        status: "approved",
        provider: "mercadopago",
        providerRef: ref,
        periodEnd,
      });
      await tx
        .update(subscriptions)
        // Si ya estaba cancelada, el cobro igual se registra pero no se reactiva el débito.
        // El plan elegido para este cobro (Común o Destacado) rige durante el mes que se acaba de pagar.
        .set({ status: sub.status === "canceled" ? "canceled" : "active", plan: sub.nextPlan, currentPeriodEnd: periodEnd, updatedAt: new Date() })
        .where(eq(subscriptions.id, sub.id));
    });
  }
}
