"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { fail, formToObject, zodErrors, type FormState } from "@/lib/form-state";
import { getSettings, saveSetting } from "@/lib/settings";
import { applyRenewal } from "@/lib/billing";
import { requestFeaturedPlan, switchToBasicPlan, syncFeaturedQueue } from "@/lib/featured";
import { addDays } from "@/lib/utils";

export async function saveSettingsAction(_: FormState, data: FormData): Promise<FormState> {
  await requireSuperadmin();
  const parsed = z
    .object({
      basicPrice: z.coerce.number().min(0, "El precio no puede ser negativo.").max(10_000_000),
      featuredPrice: z.coerce.number().min(0, "El precio no puede ser negativo.").max(10_000_000),
      trialDays: z.coerce.number().int().min(0).max(365),
      launchPromo: z.string().optional(),
      supportWhatsapp: z
        .string()
        .trim()
        .max(30)
        .refine((v) => !v || v.replace(/\D/g, "").length >= 8, "Escribí el número con característica, por ejemplo 264 436-2739."),
      supportEmail: z.union([z.literal(""), z.string().trim().toLowerCase().pipe(z.email("Ingresá un email válido."))]),
    })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  if (parsed.data.featuredPrice <= parsed.data.basicPrice)
    return fail("Revisá los datos marcados.", { featuredPrice: ["El plan Destacado tiene que costar más que el Común."] });
  await saveSetting("plan_basic_price", String(parsed.data.basicPrice));
  await saveSetting("plan_featured_price", String(parsed.data.featuredPrice));
  await saveSetting("trial_days", String(parsed.data.trialDays));
  await saveSetting("launch_promo", parsed.data.launchPromo === "on" ? "1" : "0");
  await saveSetting("support_whatsapp", parsed.data.supportWhatsapp);
  await saveSetting("support_email", parsed.data.supportEmail);
  // No hay débito automático: el precio se toma en el momento en que cada negocio paga.
  refresh();
  return { ok: true, message: "Guardado. Los precios nuevos ya se ven en la landing y en los paneles, y se cobran desde la próxima renovación de cada negocio." };
}

async function getSub(businessId: number) {
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId));
  if (!sub) throw new Error("Sin suscripción");
  return sub;
}

/** Registra un pago hecho por fuera (transferencia, efectivo): renueva un mes del plan que tiene. */
export async function manualPaymentAction(businessId: number, months: number) {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  const plan = sub.planChangesAt ? sub.nextPlan : sub.plan;
  const price = (await getSettings()).prices[plan];
  await applyRenewal({
    businessId,
    plan,
    amount: price,
    months,
    provider: "manual",
    note: `${months} ${months === 1 ? "mes" : "meses"} registrado a mano`,
  });
  await syncFeaturedQueue();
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
 * rige ya y también para los próximos cobros. Respeta el cupo de 5 destacados por localidad/provincia.
 */
export async function setPlanAction(businessId: number, plan: "basic" | "featured") {
  await requireSuperadmin();
  const sub = await getSub(businessId);
  if (sub.plan === plan && sub.nextPlan === plan) return;
  if (plan === "featured") await requestFeaturedPlan(businessId);
  else await switchToBasicPlan(businessId);
  refresh();
}
