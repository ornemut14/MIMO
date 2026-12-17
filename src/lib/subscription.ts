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
 * Cuándo hacer el primer débito al cargar la tarjeta: cuando termina lo que ya tiene
 * (prueba gratis o un período pagado). Si no le queda nada, en el momento (null).
 */
export function firstChargeDate(sub: NonNullable<Sub>, now = new Date()): Date | null {
  const candidates = [sub.status === "trialing" ? sub.trialEndsAt : null, sub.currentPeriodEnd].filter(
    (d): d is Date => !!d && d.getTime() > now.getTime() + 3_600_000,
  );
  if (!candidates.length) return null;
  return new Date(Math.max(...candidates.map((d) => d.getTime())));
}

/** Hasta cuándo queda pagado después de un cobro aprobado: un mes desde el vencimiento (o desde hoy si ya venció). */
export function periodEndAfterPayment(currentPeriodEnd: Date | null, paidAt: Date) {
  const base = currentPeriodEnd && currentPeriodEnd > paidAt ? currentPeriodEnd : paidAt;
  return addMonth(base);
}

/**
 * Si el negocio aparece en "Destacados": plan Destacado con el pago al día
 * (débito automático activo o un mes pagado vigente). En la prueba sin tarjeta, no.
 */
export function showsAsFeatured(sub: (NonNullable<Sub> & { plan: "basic" | "featured" }) | null, now = new Date()) {
  if (!sub || sub.plan !== "featured") return false;
  if (sub.status !== "active" && sub.status !== "canceled") return false;
  return subscriptionAccess(sub, now).active;
}

/**
 * ¿Tiene un mes pagado corriendo? Mientras dure, el plan no cambia: lo que elija el negocio
 * se aplica recién cuando vence, con el próximo cobro.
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
