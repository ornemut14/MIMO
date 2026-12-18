import { timingSafeEqual } from "node:crypto";
import { runReminders } from "@/lib/reminder-runner";
import { runRenewalNotices } from "@/lib/renewal-notices";
import { syncFeaturedQueue } from "@/lib/featured";

export const maxDuration = 300;

/**
 * Tareas periódicas: cupos de Destacados, recordatorios a clientas y avisos de vencimiento del plan.
 * - En un servidor propio corren solas cada hora (instrumentation.ts).
 * - En Vercel las dispara el cron de vercel.json (GET), que manda "Authorization: Bearer <CRON_SECRET>".
 * - Un cron externo puede usar POST con el mismo header.
 */
export async function GET(req: Request) {
  return POST(req);
}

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
