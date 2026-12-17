import "server-only";
import { logError } from "@/lib/monitor";
import { runReminders } from "@/lib/reminder-runner";
import { syncFeaturedQueue } from "@/lib/featured";

const HOUR = 60 * 60 * 1000;
const g = globalThis as unknown as { __mimoScheduler?: boolean };

/**
 * Corre cada hora los cupos de Destacados y los recordatorios dentro del mismo servidor (lo llama instrumentation.ts).
 * Con varias copias del servidor no pasa nada: cada aviso tiene una clave única y no se repite.
 * Para usar un cron externo en su lugar: REMINDERS_SCHEDULER=off y /api/cron/recordatorios.
 */
export function startScheduler() {
  if (g.__mimoScheduler) return;
  g.__mimoScheduler = true;
  const tick = async () => {
    // Cupos de Destacados: libera vencidos y avisa al siguiente de la lista.
    await syncFeaturedQueue().catch((e) => logError("destacados", e));
    await runReminders().catch((e) => logError("recordatorios", e));
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, HOUR).unref();
}
