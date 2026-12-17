"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { fail, formToObject, zodErrors, type FormState } from "@/lib/form-state";
import { getSettings, saveSetting } from "@/lib/settings";
import { syncPrices } from "@/lib/mercadopago";
import { PLANS } from "@/lib/plans";
import { requestFeaturedPlan, switchToBasicPlan, syncFeaturedQueue } from "@/lib/featured";
import { addDays } from "@/lib/utils";
import { addMonths } from "@/lib/subscription";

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
  // Los precios nuevos rigen en todos lados: landing, registro, panel de cada negocio y débitos automáticos.
  const failed = await syncPrices(
    { basic: parsed.data.basicPrice, featured: parsed.data.featuredPrice },
    { basic: PLANS.basic.name, featured: PLANS.featured.name },
  );
  refresh();
  if (failed) return fail(`Precios guardados, pero ${failed} débito(s) de Mercado Pago no se pudieron actualizar. Volvé a guardar en unos minutos.`);
  return { ok: true, message: "Guardado. Los precios nuevos ya se ven en la landing y en los paneles, y rigen desde el próximo cobro de cada negocio." };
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
  const price = (await getSettings()).prices[sub.nextPlan];
  const now = new Date();
  const base =
    sub.currentPeriodEnd && sub.currentPeriodEnd > now
      ? sub.currentPeriodEnd
      : sub.status === "trialing" && sub.trialEndsAt && sub.trialEndsAt > now
        ? sub.trialEndsAt
        : now;
  const end = addMonths(base, months);
  await db.transaction(async (tx) => {
    await tx.insert(payments).values({
      businessId,
      amount: String(price * months),
      status: "approved",
      provider: "manual",
      periodEnd: end,
      note: `${months} ${months === 1 ? "mes" : "meses"} registrado a mano`,
    });
    // El pago es por el plan elegido para el próximo mes: pasa a regir ya.
    await tx.update(subscriptions).set({ status: "active", plan: sub.nextPlan, currentPeriodEnd: end, updatedAt: now }).where(eq(subscriptions.id, sub.id));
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
  // Suspender libera el cupo si estaba en Destacados; reactivar vuelve a evaluar la lista.
  await syncFeaturedQueue();
  refresh();
}

/**
 * El admin cambia el plan de un negocio en el acto (por ejemplo, una cortesía o un pago por fuera):
 * rige ya y también para los próximos cobros. Respeta el cupo de 5 destacados.
 */
export async function setPlanAction(businessId: number, plan: "basic" | "featured") {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  if (sub.plan === plan && sub.nextPlan === plan) return;
  if (plan === "featured") await requestFeaturedPlan(businessId, { immediate: true });
  else await switchToBasicPlan(businessId);
  refresh();
}
