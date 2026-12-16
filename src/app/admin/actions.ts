"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { fail, formToObject, zodErrors, type FormState } from "@/lib/form-state";
import { getSettings, saveSetting } from "@/lib/settings";
import { changeAmount, mercadoPagoEnabled } from "@/lib/mercadopago";
import { PLANS } from "@/lib/plans";
import { addDays } from "@/lib/utils";

export async function saveSettingsAction(_: FormState, data: FormData): Promise<FormState> {
  await requireSuperadmin();
  const parsed = z
    .object({
      basicPrice: z.coerce.number().min(0, "El precio no puede ser negativo.").max(10_000_000),
      featuredPrice: z.coerce.number().min(0, "El precio no puede ser negativo.").max(10_000_000),
      trialDays: z.coerce.number().int().min(0).max(365),
    })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  if (parsed.data.featuredPrice <= parsed.data.basicPrice)
    return fail("Revisá los datos marcados.", { featuredPrice: ["El plan Destacado tiene que costar más que el Común."] });
  await saveSetting("plan_basic_price", String(parsed.data.basicPrice));
  await saveSetting("plan_featured_price", String(parsed.data.featuredPrice));
  await saveSetting("trial_days", String(parsed.data.trialDays));
  refresh();
  return { ok: true, message: "Guardado. Los cambios de precio se aplican a los negocios que se registren de ahora en más; los actuales mantienen el suyo." };
}

async function getSub(businessId: number) {
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId));
  if (!sub) throw new Error("Sin suscripción");
  return sub;
}

/** Registra un pago hecho por fuera (transferencia, efectivo) y extiende un mes. */
export async function manualPaymentAction(businessId: number, months: number) {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  const price = sub.amount ? Number(sub.amount) : (await getSettings()).prices[sub.plan];
  const now = new Date();
  const base =
    sub.currentPeriodEnd && sub.currentPeriodEnd > now
      ? sub.currentPeriodEnd
      : sub.status === "trialing" && sub.trialEndsAt && sub.trialEndsAt > now
        ? sub.trialEndsAt
        : now;
  const end = new Date(base);
  end.setUTCMonth(end.getUTCMonth() + months);
  await db.transaction(async (tx) => {
    await tx.insert(payments).values({
      businessId,
      amount: String(price * months),
      status: "approved",
      provider: "manual",
      periodEnd: end,
      note: `${months} ${months === 1 ? "mes" : "meses"} registrado a mano`,
    });
    await tx.update(subscriptions).set({ status: "active", currentPeriodEnd: end, updatedAt: now }).where(eq(subscriptions.id, sub.id));
  });
  refresh();
}

export async function extendTrialAction(businessId: number, days: number) {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  const base = sub.trialEndsAt && sub.trialEndsAt > new Date() ? sub.trialEndsAt : new Date();
  await db
    .update(subscriptions)
    .set({ status: "trialing", trialEndsAt: addDays(base, days), updatedAt: new Date() })
    .where(eq(subscriptions.id, sub.id));
  refresh();
}

export async function setSubscriptionStatusAction(businessId: number, status: "suspended" | "active") {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  // Reactivar devuelve el estado que corresponde por fechas (prueba o pago).
  const next = status === "suspended" ? "suspended" : sub.currentPeriodEnd ? "active" : "trialing";
  await db.update(subscriptions).set({ status: next, updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
  refresh();
}

/** Cambia el plan de un negocio (por ejemplo, si paga por fuera). Toma el precio vigente del plan. */
export async function setPlanAction(businessId: number, plan: "basic" | "featured") {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  if (sub.plan === plan) return;
  const { prices } = await getSettings();
  if (sub.status === "active" && sub.providerRef && mercadoPagoEnabled()) await changeAmount(sub.providerRef, prices[plan], PLANS[plan].name);
  await db.update(subscriptions).set({ plan, amount: String(prices[plan]), updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
  refresh();
}
