import { daysUntil, fmtDate } from "./utils";

type Sub = {
  status: "trialing" | "active" | "past_due" | "suspended" | "canceled";
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
} | null;

/** Margen después del vencimiento antes de bloquear el panel (para que el pago se acredite). */
const GRACE_DAYS = 3;

export type Access = {
  active: boolean;
  label: string;
  tone: "ok" | "warn" | "bad";
  daysLeft: number | null;
};

/** Si el negocio puede operar y cómo mostrar su estado. */
export function subscriptionAccess(sub: Sub, now = new Date()): Access {
  if (!sub) return { active: false, label: "Sin suscripción", tone: "bad", daysLeft: null };
  if (sub.status === "suspended") return { active: false, label: "Suspendida", tone: "bad", daysLeft: null };

  // Cancelada: no se cobra más, pero sigue andando hasta el final de lo que ya pagó.
  if (sub.status === "canceled") {
    const end = sub.currentPeriodEnd;
    if (end && end > now) return { active: true, label: `Cancelada · activa hasta el ${fmtDate(end)}`, tone: "warn", daysLeft: daysUntil(end) };
    return { active: false, label: "Cancelada", tone: "bad", daysLeft: null };
  }

  if (sub.status === "trialing") {
    const d = daysUntil(sub.trialEndsAt);
    if (sub.trialEndsAt && sub.trialEndsAt > now)
      return { active: true, label: `Prueba gratis · ${d} ${d === 1 ? "día" : "días"}`, tone: d! <= 3 ? "warn" : "ok", daysLeft: d };
    return { active: false, label: "Prueba vencida", tone: "bad", daysLeft: d };
  }

  const end = sub.currentPeriodEnd;
  const d = daysUntil(end);
  if (sub.status === "past_due" && (!end || end <= now)) {
    if (end && end.getTime() + GRACE_DAYS * 86_400_000 > now.getTime()) return { active: true, label: "Pago rechazado", tone: "warn", daysLeft: d };
    return { active: false, label: "Pago rechazado", tone: "bad", daysLeft: d };
  }
  if (!end || end > now) return { active: true, label: "Activa", tone: "ok", daysLeft: d };
  if (end.getTime() + GRACE_DAYS * 86_400_000 > now.getTime()) return { active: true, label: "Pago pendiente", tone: "warn", daysLeft: d };
  return { active: false, label: "Vencida", tone: "bad", daysLeft: d };
}

/**
 * Suma meses sin pasarse: si el mes de destino no tiene ese día, usa el último
 * (30/01 + 1 mes = 28/02, no 02/03).
 */
export function addMonths(d: Date, months: number) {
  const n = new Date(d);
  const day = n.getUTCDate();
  n.setUTCDate(1);
  n.setUTCMonth(n.getUTCMonth() + months);
  const last = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).getUTCDate();
  n.setUTCDate(Math.min(day, last));
  return n;
}

export const addMonth = (d: Date) => addMonths(d, 1);

/**
 * Si el negocio aparece en "Destacados": plan Destacado con el pago al día
 * (un mes pagado vigente), o en la prueba gratis si entró con la promoción de lanzamiento.
 */
export function showsAsFeatured(sub: (NonNullable<Sub> & { plan: "basic" | "featured" }) | null, now = new Date()) {
  if (!sub || sub.plan !== "featured") return false;
  // En prueba solo tiene Destacado si se lo dio la promoción de lanzamiento o el admin: se ve mientras dure la prueba.
  if (sub.status === "trialing") return !!sub.trialEndsAt && sub.trialEndsAt > now;
  if (sub.status !== "active" && sub.status !== "canceled") return false;
  return subscriptionAccess(sub, now).active;
}

/**
 * ¿Tiene un mes pagado corriendo? Mientras dure, el plan no cambia: si renueva antes,
 * el plan nuevo rige recién cuando vence.
 */
export function paidMonthRunning(sub: Sub, now = new Date()) {
  if (!sub || (sub.status !== "active" && sub.status !== "canceled")) return false;
  return !!sub.currentPeriodEnd && sub.currentPeriodEnd > now;
}

/** Eligió Destacado para el mes que viene: tiene reservado uno de los lugares desde ahora. */
export function reservesNextFeatured(
  sub: (NonNullable<Sub> & { plan: "basic" | "featured"; nextPlan: "basic" | "featured" }) | null,
  now = new Date(),
) {
  return !!sub && sub.plan === "basic" && sub.nextPlan === "featured" && paidMonthRunning(sub, now);
}

/** Días antes del vencimiento en que aparece el aviso y se puede renovar. */
export const RENEW_WINDOW_DAYS = 7;

export type RenewalState = {
  /** Si ahora puede elegir plan y pagar. */
  canPay: boolean;
  /** Cuándo vence lo que tiene (prueba o mes pagado). */
  dueAt: Date | null;
  /** Desde cuándo puede renovar (si todavía no puede). */
  opensAt: Date | null;
  /** Vence dentro de los próximos días o ya venció: hay que avisarle. */
  dueSoon: boolean;
  expired: boolean;
};

/**
 * No hay débito automático: cada mes el negocio elige plan y paga.
 * Puede pagar en la prueba, con el plan vencido o en los últimos días del mes pagado.
 */
export function renewalState(sub: Sub, now = new Date()): RenewalState {
  const off = { canPay: false, dueAt: null, opensAt: null, dueSoon: false, expired: false };
  if (!sub || sub.status === "suspended") return off;
  const windowMs = RENEW_WINDOW_DAYS * 86_400_000;
  const paidEnd = sub.currentPeriodEnd;
  const trialEnd = sub.status === "trialing" ? sub.trialEndsAt : null;
  const dueAt = paidEnd && (!trialEnd || paidEnd > trialEnd) ? paidEnd : trialEnd;
  if (!dueAt) return { ...off, canPay: true, expired: true };
  const expired = dueAt <= now;
  const dueSoon = expired || dueAt.getTime() - now.getTime() <= windowMs;
  // En la prueba se puede pagar cuando quiera (el mes arranca al terminar la prueba).
  if (sub.status === "trialing" && !paidEnd) return { canPay: true, dueAt, opensAt: null, dueSoon, expired };
  if (dueSoon) return { canPay: true, dueAt, opensAt: null, dueSoon, expired };
  return { canPay: false, dueAt, opensAt: new Date(dueAt.getTime() - windowMs), dueSoon: false, expired: false };
}
