import { timingSafeEqual } from "node:crypto";
import { runReminders } from "@/lib/reminder-runner";
import { runRenewalNotices } from "@/lib/renewal-notices";
import { syncFeaturedQueue } from "@/lib/featured";

/**
 * Para un cron externo (opcional): POST con "Authorization: Bearer <CRON_SECRET>".
 * Por defecto el propio servidor corre esto cada hora (instrumentation.ts): cupos de Destacados,
 * recordatorios a clientas y avisos de vencimiento del plan a los negocios.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  await syncFeaturedQueue();
  const reminders = await runReminders();
  const renewals = await runRenewalNotices();
  return Response.json({ ...reminders, renewals: renewals.sent });
}
