import "server-only";
import { and, eq, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import type { PlanId } from "./plans";
import { addMonths, paidMonthRunning } from "./subscription";

/**
 * Renovación mensual SIN cobro automático: cada mes el negocio elige su plan y paga.
 * Este módulo registra el pago y extiende el período; lo usan el webhook de Mercado Pago
 * y el pago manual del admin.
 */

/**
 * Registra un pago aprobado y suma `months` meses del plan elegido.
 * - Si todavía tiene un mes pagado corriendo, el plan nuevo rige recién cuando vence
 *   (se guarda en `nextPlan` y `planChangesAt`).
 * - Si está en la prueba, el mes pagado arranca al terminar la prueba y el plan rige ya.
 * - Si estaba vencido, arranca hoy.
 * Es idempotente por `providerRef`: el mismo pago avisado dos veces no suma dos meses.
 */
export async function applyRenewal(input: {
  businessId: number;
  plan: PlanId;
  amount: number;
  months?: number;
  provider: "mercadopago" | "manual";
  providerRef?: string;
  note?: string;
}) {
  const months = input.months ?? 1;
  return db.transaction(async (tx) => {
    if (input.providerRef) {
      const [dup] = await tx.select({ id: payments.id }).from(payments).where(eq(payments.providerRef, input.providerRef));
      if (dup) return false;
    }
    // Bloquea la fila: dos avisos simultáneos no pueden sumar el mismo mes dos veces.
    const [sub] = await tx.select().from(subscriptions).where(eq(subscriptions.businessId, input.businessId)).for("update");
    if (!sub) throw new Error("Sin suscripción");
    const now = new Date();
    const running = paidMonthRunning(sub, now);
    const inTrial = sub.status === "trialing" && !!sub.trialEndsAt && sub.trialEndsAt > now;
    const base = running ? sub.currentPeriodEnd! : inTrial ? sub.trialEndsAt! : now;
    const end = addMonths(base, months);

    await tx.insert(payments).values({
      businessId: input.businessId,
      amount: String(input.amount * months),
      status: "approved",
      provider: input.provider,
      providerRef: input.providerRef,
      periodEnd: end,
      note: input.note,
    });
    const changesLater = running && input.plan !== sub.plan;
    await tx
      .update(subscriptions)
      .set({
        status: "active",
        currentPeriodEnd: end,
        amount: String(input.amount),
        ...(changesLater
          ? { nextPlan: input.plan, planChangesAt: sub.currentPeriodEnd }
          : { plan: input.plan, nextPlan: input.plan, planChangesAt: null }),
        updatedAt: now,
      })
      .where(eq(subscriptions.id, sub.id));
    return true;
  });
}

/** Aplica los planes ya pagados cuyo mes anterior terminó (lo llaman los cupos y la tarea de cada hora). */
export async function applyScheduledPlanChanges(now = new Date()) {
  await db
    .update(subscriptions)
    .set({ plan: sql`${subscriptions.nextPlan}`, planChangesAt: null, updatedAt: now })
    .where(and(isNotNull(subscriptions.planChangesAt), lte(subscriptions.planChangesAt, now)));
}
