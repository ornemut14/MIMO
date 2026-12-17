import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { APP_NAME, APP_URL } from "./config";
import { applyRenewal } from "./billing";
import { isPlan, PLANS, type PlanId } from "./plans";

/**
 * Cobro con Mercado Pago, SIN débito automático (Checkout Pro: un pago por vez).
 * Cada mes, antes de que venza, el negocio elige su plan y toca "Pagar": recién ahí se cobra.
 * Si no paga, el plan vence y no se le cobra nada.
 * Se activa al completar MP_ACCESS_TOKEN y MP_WEBHOOK_SECRET en el .env.
 * Docs: https://www.mercadopago.com.ar/developers/es/docs/checkout-pro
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

/** Hasta cuándo sirve el link de pago (después hay que volver a tocar "Pagar"). */
const LINK_HOURS = 72;

/**
 * Crea el link de pago de un mes del plan elegido y devuelve la URL de Mercado Pago.
 * La referencia lleva el negocio y el plan: al acreditarse el pago, se renueva ese plan.
 */
export async function createPaymentLink(input: { businessId: number; plan: PlanId; amount: number; payerEmail: string }) {
  const now = new Date();
  const pref = await mp<{ id: string; init_point: string }>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [
        {
          id: `plan-${input.plan}`,
          title: `${APP_NAME} · plan ${PLANS[input.plan].name} · 1 mes`,
          quantity: 1,
          unit_price: input.amount,
          currency_id: "ARS",
        },
      ],
      payer: { email: input.payerEmail },
      external_reference: `${input.businessId}:${input.plan}`,
      back_urls: {
        success: `${APP_URL}/negocio/suscripcion?mp=ok`,
        pending: `${APP_URL}/negocio/suscripcion?mp=pendiente`,
        failure: `${APP_URL}/negocio/suscripcion?mp=error`,
      },
      auto_return: "approved",
      notification_url: `${APP_URL}/api/mercadopago/webhook`,
      statement_descriptor: APP_NAME.slice(0, 22),
      expires: true,
      expiration_date_from: now.toISOString(),
      expiration_date_to: new Date(now.getTime() + LINK_HOURS * 3_600_000).toISOString(),
    }),
  });
  return pref.init_point;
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

/**
 * Procesa un aviso de Mercado Pago. Solo importan los pagos aprobados: renuevan un mes
 * del plan que eligió el negocio. Es idempotente (el mismo pago no suma dos meses).
 */
export async function handleNotification(type: string, id: string) {
  if (type !== "payment") return;
  const p = await mp<{ id: number; status: string; transaction_amount: number; currency_id: string; external_reference: string | null }>(
    `/v1/payments/${encodeURIComponent(id)}`,
  );
  if (p.status !== "approved" || p.currency_id !== "ARS") return;
  const [businessId, plan] = String(p.external_reference ?? "").split(":");
  if (!Number(businessId) || !isPlan(plan)) return;
  await applyRenewal({
    businessId: Number(businessId),
    plan,
    amount: p.transaction_amount,
    provider: "mercadopago",
    providerRef: `mp:${p.id}`,
  });
}
