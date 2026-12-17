import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { businessReminders, businesses, notificationLog, subscriptions } from "@/db/schema";
import { logError } from "@/lib/monitor";
import { pushEnabled, sendPush } from "@/lib/push";
import { fillTemplate, reminderDue } from "@/lib/reminders";
import { saveSetting } from "@/lib/settings";
import { subscriptionAccess } from "@/lib/subscription";

/**
 * Manda los recordatorios que tocan. Lo corre el servidor cada hora (instrumentation.ts)
 * o un cron externo con /api/cron/recordatorios. Es seguro correrlo de más: cada aviso
 * tiene una clave única, así que nunca se manda dos veces el mismo.
 */
export async function runReminders(now = new Date()) {
  if (!pushEnabled()) return { sent: 0, skipped: "push desactivado" };
  const list = await db
    .select({ reminder: businessReminders, business: businesses, subscription: subscriptions })
    .from(businessReminders)
    .innerJoin(businesses, eq(businesses.id, businessReminders.businessId))
    .leftJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
    .where(eq(businessReminders.enabled, true));

  let sent = 0;
  for (const { reminder, business, subscription } of list) {
    // Un negocio con la suscripción vencida no manda avisos.
    if (!subscriptionAccess(subscription, now).active) continue;
    try {
      sent += await runForBusiness(reminder, business, now);
    } catch (e) {
      await logError("recordatorios", e, { path: `negocio ${business.id}` });
    }
  }
  await saveSetting("reminders_last_run", now.toISOString());
  return { sent };
}

async function runForBusiness(reminder: typeof businessReminders.$inferSelect, business: typeof businesses.$inferSelect, now: Date) {
  const cutoff = new Date(now.getTime() - reminder.intervalDays * 86_400_000);
  // Clientas con avisos activados cuya última visita fue hace al menos N días.
  const [rows] = (await db.execute(sql`
    SELECT bc.user_id AS userId, bc.last_visit_at AS lastVisit, u.name AS name,
      (SELECT COUNT(*) FROM notification_log n
        WHERE n.business_id = bc.business_id AND n.user_id = bc.user_id AND n.kind = 'reminder' AND n.created_at > bc.last_visit_at) AS sentSince,
      (SELECT MAX(n.created_at) FROM notification_log n
        WHERE n.business_id = bc.business_id AND n.user_id = bc.user_id AND n.kind = 'reminder') AS lastSent
    FROM business_customers bc
    JOIN users u ON u.id = bc.user_id
    WHERE bc.business_id = ${business.id}
      AND bc.last_visit_at IS NOT NULL
      AND bc.last_visit_at <= ${cutoff}
      AND EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = bc.user_id)
    LIMIT 2000
  `)) as unknown as [{ userId: number; lastVisit: Date | string; name: string; sentSince: number | string; lastSent: Date | string | null }[]];

  let sent = 0;
  for (const r of rows) {
    const lastVisit = toDate(r.lastVisit);
    const n = reminderDue({
      lastVisit,
      intervalDays: reminder.intervalDays,
      sentSinceVisit: Number(r.sentSince),
      lastSentAt: r.lastSent ? toDate(r.lastSent) : null,
      now,
    });
    if (!n) continue;
    // La clave única evita duplicados aunque el proceso corra dos veces a la vez.
    const dedupeKey = `r:${business.id}:${r.userId}:${lastVisit.getTime()}:${n}`;
    let logId: number;
    try {
      const [res] = await db.insert(notificationLog).values({ businessId: business.id, userId: r.userId, kind: "reminder", dedupeKey });
      logId = res.insertId;
    } catch (e) {
      if (isDuplicate(e)) continue; // ya se mandó (otro proceso lo tomó)
      throw e;
    }
    const vars = { name: r.name, business: business.name };
    const delivered = await sendPush(r.userId, {
      title: fillTemplate(reminder.title, vars),
      body: fillTemplate(reminder.body, vars),
      url: `/n/${business.slug}`,
      tag: `recordatorio-${business.id}`,
    });
    await db.update(notificationLog).set({ delivered }).where(eq(notificationLog.id, logId));
    if (delivered) sent++;
  }
  return sent;
}

function toDate(v: Date | string) {
  return v instanceof Date ? v : new Date(String(v).replace(" ", "T") + (String(v).endsWith("Z") ? "" : "Z"));
}

function isDuplicate(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code === "ER_DUP_ENTRY" || err.cause?.code === "ER_DUP_ENTRY";
}
