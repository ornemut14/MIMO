import { syncFeaturedQueue } from "@/lib/featured";

/**
 * Pone al día los cupos del plan Destacado (libera vencidos y avisa al siguiente
 * de la lista). Se puede llamar desde un cron externo cada tanto; además la app
 * lo ejecuta al entrar al directorio o a Plan y cobro.
 *
 * Si definís CRON_SECRET en el .env, hay que mandar `Authorization: Bearer <secreto>`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("No autorizado", { status: 401 });
  }
  const result = await syncFeaturedQueue();
  return Response.json(result);
}
