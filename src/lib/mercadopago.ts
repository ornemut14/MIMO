import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import { APP_NAME, APP_URL } from "./config";

/**
 * Suscripción mensual con Mercado Pago (API de "preapproval": débito automático).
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
};

/** Crea la suscripción en Mercado Pago y devuelve el link de pago. */
export async function createCheckout(businessId: number, payerEmail: string, price: number) {
  const p = await mp<Preapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify({
      reason: `${APP_NAME} · suscripción mensual`,
      external_reference: String(businessId),
      payer_email: payerEmail,
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: price, currency_id: "ARS" },
      back_url: `${APP_URL}/negocio/suscripcion?mp=volver`,
      status: "pending",
    }),
  });
  await db.update(subscriptions).set({ providerRef: p.id, updatedAt: new Date() }).where(eq(subscriptions.businessId, businessId));
  return p.init_point;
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

const addMonth = (d: Date) => {
  const n = new Date(d);
  n.setUTCMonth(n.getUTCMonth() + 1);
  return n;
};

/** Procesa un aviso de Mercado Pago. Es idempotente: repetir el mismo aviso no duplica nada. */
export async function handleNotification(type: string, id: string) {
  if (type === "subscription_preapproval") {
    const p = await mp<Preapproval>(`/preapproval/${id}`);
    const businessId = Number(p.external_reference);
    if (!businessId) return;
    const status = p.status === "authorized" ? "active" : p.status === "cancelled" ? "canceled" : p.status === "paused" ? "past_due" : null;
    if (!status) return;
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId));
    if (!sub) return;
    await db
      .update(subscriptions)
      .set({
        status,
        providerRef: p.id,
        // Al autorizar, si venía de la prueba, el período arranca cuando termina la prueba.
        currentPeriodEnd:
          status === "active" && !sub.currentPeriodEnd
            ? sub.trialEndsAt && sub.trialEndsAt > new Date()
              ? sub.trialEndsAt
              : addMonth(new Date())
            : sub.currentPeriodEnd,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.businessId, businessId));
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
    const base = sub.currentPeriodEnd && sub.currentPeriodEnd > new Date() ? sub.currentPeriodEnd : new Date();
    const periodEnd = addMonth(base);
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
        .set({ status: "active", currentPeriodEnd: periodEnd, updatedAt: new Date() })
        .where(eq(subscriptions.id, sub.id));
    });
  }
}
