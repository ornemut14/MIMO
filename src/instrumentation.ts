import type { Instrumentation } from "next";

/** Al arrancar el servidor: tareas programadas (recordatorios push cada hora). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // En Vercel no hay un servidor prendido todo el tiempo: las tareas las dispara el cron de vercel.json.
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.REMINDERS_SCHEDULER === "off" || process.env.VERCEL) return;
  const { startScheduler } = await import("./lib/scheduler");
  startScheduler();
}

/** Todo error del servidor queda registrado para verlo en Admin → Monitoreo. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("./lib/monitor");
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  await logError(`${context.routeType}`, err, { path: request.path, method: request.method, digest });
};
