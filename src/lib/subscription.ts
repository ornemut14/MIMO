import { daysUntil } from "./utils";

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
  if (sub.status === "canceled") return { active: false, label: "Cancelada", tone: "bad", daysLeft: null };

  if (sub.status === "trialing") {
    const d = daysUntil(sub.trialEndsAt);
    if (sub.trialEndsAt && sub.trialEndsAt > now)
      return { active: true, label: `Prueba gratis · ${d} ${d === 1 ? "día" : "días"}`, tone: d! <= 3 ? "warn" : "ok", daysLeft: d };
    return { active: false, label: "Prueba vencida", tone: "bad", daysLeft: d };
  }

  const end = sub.currentPeriodEnd;
  const d = daysUntil(end);
  if (!end || end > now) return { active: true, label: "Activa", tone: d !== null && d <= 3 ? "warn" : "ok", daysLeft: d };
  if (end.getTime() + GRACE_DAYS * 86_400_000 > now.getTime())
    return { active: true, label: "Pago pendiente", tone: "warn", daysLeft: d };
  return { active: false, label: "Vencida", tone: "bad", daysLeft: d };
}
