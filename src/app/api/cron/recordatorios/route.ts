import { timingSafeEqual } from "node:crypto";
import { runReminders } from "@/lib/reminder-runner";

/**
 * Para un cron externo (opcional): POST con "Authorization: Bearer <CRON_SECRET>".
 * Por defecto el propio servidor corre los recordatorios cada hora (instrumentation.ts).
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  return Response.json(await runReminders());
}
