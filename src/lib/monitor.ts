import "server-only";
import { db } from "@/db";
import { errorLogs } from "@/db/schema";

/**
 * Guarda un error del servidor para verlo en Admin → Monitoreo.
 * Nunca tira: si la base no responde, al menos queda en la consola.
 */
export async function logError(source: string, err: unknown, extra: { path?: string; method?: string; digest?: string } = {}) {
  const e = err instanceof Error ? err : new Error(String(err));
  console.error(`[${source}]`, e);
  try {
    await db.insert(errorLogs).values({
      source: source.slice(0, 40),
      message: (e.message || "Error sin mensaje").slice(0, 500),
      digest: extra.digest?.slice(0, 64),
      path: extra.path?.slice(0, 300),
      method: extra.method?.slice(0, 10),
      stack: e.stack?.slice(0, 8000),
    });
  } catch (dbErr) {
    console.error("[monitor] no se pudo guardar el error", dbErr);
  }
}
