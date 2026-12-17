import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { businessMembers, businesses, notificationLog, subscriptions, users } from "@/db/schema";
import { APP_URL } from "@/lib/config";
import { sendMail } from "@/lib/mail";
import { logError } from "@/lib/monitor";
import { pushEnabled, sendPush } from "@/lib/push";
import { renewalState } from "@/lib/subscription";
import { fmtDate } from "@/lib/utils";

/** Cuántos días antes del vencimiento se avisa (y al vencer, 0). */
const NOTICE_DAYS = [7, 3, 1, 0] as const;

/**
 * Avisa al dueño de cada negocio que su plan está por vencer (7, 3 y 1 día antes y al vencer),
 * por mail y push. No hay cobro automático: el aviso lo lleva a elegir plan y pagar.
 * Cada aviso tiene clave única: correrlo de más no repite nada.
 */
export async function runRenewalNotices(now = new Date()) {
  const rows = await db
    .select({ sub: subscriptions, business: businesses, ownerId: users.id, ownerEmail: users.email, ownerName: users.name })
    .from(subscriptions)
    .innerJoin(businesses, eq(businesses.id, subscriptions.businessId))
    .innerJoin(businessMembers, and(eq(businessMembers.businessId, businesses.id), eq(businessMembers.role, "owner")))
    .innerJoin(users, eq(users.id, businessMembers.userId))
    .where(inArray(subscriptions.status, ["trialing", "active", "past_due"]));

  let sent = 0;
  for (const { sub, business, ownerId, ownerEmail, ownerName } of rows) {
    // Ya renovó el mes que viene: no hay nada que avisar.
    if (sub.planChangesAt) continue;
    const r = renewalState(sub, now);
    if (!r.dueAt || !r.dueSoon) continue;
    const daysLeft = Math.max(0, Math.ceil((r.dueAt.getTime() - now.getTime()) / 86_400_000));
    // El aviso que toca: el más cercano de 7/3/1/0 que ya se alcanzó.
    const step = NOTICE_DAYS.find((d) => daysLeft <= d && (d === 0 || daysLeft > nextStep(d)));
    if (step === undefined) continue;
    // Vencido hace más de 3 días: no se insiste más.
    if (r.expired && now.getTime() - r.dueAt.getTime() > 3 * 86_400_000) continue;

    const dedupeKey = `renewal:${business.id}:${r.dueAt.toISOString().slice(0, 10)}:${step}`;
    try {
      await db.insert(notificationLog).values({ businessId: business.id, userId: ownerId, kind: "renewal", dedupeKey });
    } catch (e) {
      if (isDuplicate(e)) continue;
      await logError("renovacion", e, { path: `negocio ${business.id}` });
      continue;
    }
    const trial = sub.status === "trialing" && !sub.currentPeriodEnd;
    const what = trial ? "Tu prueba gratis" : "Tu plan";
    const title = r.expired ? `${what} de ${business.name} venció` : `${what} vence ${step === 1 ? "mañana" : `el ${fmtDate(r.dueAt)}`}`;
    const body = r.expired
      ? "Elegí tu plan y pagalo para volver a cargar sellos y aparecer en la app."
      : "Elegí con qué plan seguís el mes que viene (Común o Destacado) y tocá «Pagar». No hay cobros automáticos.";
    const url = "/negocio/suscripcion";
    try {
      const delivered = pushEnabled() ? await sendPush(ownerId, { title, body, url, tag: `renovar-${business.id}` }) : 0;
      await sendMail(ownerEmail, title, `Hola ${ownerName.split(" ")[0]}`, `${title}. ${body}`, { label: "Renovar plan", url: `${APP_URL}${url}` });
      await db.update(notificationLog).set({ delivered }).where(eq(notificationLog.dedupeKey, dedupeKey));
      sent++;
    } catch (e) {
      await logError("renovacion", e, { path: `negocio ${business.id}` });
    }
  }
  return { sent };
}

const nextStep = (d: number) => {
  const i = NOTICE_DAYS.indexOf(d as (typeof NOTICE_DAYS)[number]);
  return i < NOTICE_DAYS.length - 1 ? NOTICE_DAYS[i + 1] : -1;
};

function isDuplicate(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code === "ER_DUP_ENTRY" || err.cause?.code === "ER_DUP_ENTRY";
}
