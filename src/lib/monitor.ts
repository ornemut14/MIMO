import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { errorLogs, users } from "@/db/schema";

/** Errores que no son fallas nuestras y no ameritan un mail (igual quedan en Monitoreo). */
const QUIET = [
  // Una pestaña vieja que quedó abierta después de una actualización: se arregla sola al recargar.
  /Failed to find Server Action/i,
  /This request might be from an older or newer deployment/i,
  // La clienta cerró la pestaña o se cortó su conexión a mitad de camino.
  /aborted|ECONNRESET|The operation was aborted/i,
];

/** Como mucho un mail por el mismo error cada hora, y nunca más de 10 por hora en total. */
const ALERT_WINDOW_MS = 60 * 60_000;
const MAX_ALERTS_PER_HOUR = 10;

/**
 * Guarda un error del servidor para verlo en Admin → Monitoreo y, si es nuevo,
 * avisa por mail a la administración. Nunca tira: si la base no responde, al menos queda en la consola.
 */
export async function logError(source: string, err: unknown, extra: { path?: string; method?: string; digest?: string } = {}) {
  const e = err instanceof Error ? err : new Error(String(err));
  console.error(`[${source}]`, e);
  const row = {
    source: source.slice(0, 40),
    message: (e.message || "Error sin mensaje").slice(0, 500),
    digest: extra.digest?.slice(0, 64),
    path: extra.path?.slice(0, 300),
    method: extra.method?.slice(0, 10),
    stack: e.stack?.slice(0, 8000),
  };
  try {
    await db.insert(errorLogs).values(row);
  } catch (dbErr) {
    console.error("[monitor] no se pudo guardar el error", dbErr);
    return;
  }
  try {
    await alertAdmins(row);
  } catch (alertErr) {
    console.error("[monitor] no se pudo avisar por mail", alertErr);
  }
}

async function alertAdmins(row: { source: string; message: string; path?: string; method?: string }) {
  // Si lo que falló es el correo, avisar por correo no tiene sentido (y podría repetirse sin fin).
  if (row.source === "mail" || QUIET.some((re) => re.test(row.message))) return;
  const since = new Date(Date.now() - ALERT_WINDOW_MS);
  const [[same], [total]] = await Promise.all([
    db
      .select({ n: count() })
      .from(errorLogs)
      .where(and(eq(errorLogs.source, row.source), eq(errorLogs.message, row.message), gte(errorLogs.createdAt, since))),
    db.select({ n: count() }).from(errorLogs).where(gte(errorLogs.createdAt, since)),
  ]);
  // El que se acaba de guardar ya cuenta: si hay más de uno igual en la última hora, ya se avisó.
  if (Number(same?.n ?? 0) > 1 || Number(total?.n ?? 0) > MAX_ALERTS_PER_HOUR) return;

  const admins = await db.select({ email: users.email }).from(users).where(eq(users.isSuperadmin, true));
  if (!admins.length) return;
  const [{ sendMail }, { APP_NAME, APP_URL }] = await Promise.all([import("./mail"), import("./config")]);
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
  const when = new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
  for (const admin of admins) {
    await sendMail(
      admin.email,
      `⚠️ Falla en ${APP_NAME}: ${row.source}`,
      "Algo falló en el sistema",
      `<b>Dónde:</b> ${esc(row.source)}${row.path ? ` · ${esc(row.method ? `${row.method} ` : "")}${esc(row.path)}` : ""}<br>` +
        `<b>Qué pasó:</b> ${esc(row.message)}<br><b>Cuándo:</b> ${when}<br><br>` +
        "Si el mismo error se repite, no te llega otro mail durante una hora. El detalle completo está en Monitoreo.",
      { label: "Ver en Monitoreo", url: `${APP_URL}/admin/monitoreo` },
    );
  }
}
