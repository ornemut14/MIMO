import { eq, max } from "drizzle-orm";
import { db } from "@/db";
import { cardEvents } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { subscribeUser } from "@/lib/realtime";

/** En Vercel una función dura como máximo esto; el navegador se reconecta solo al cortarse. */
export const maxDuration = 300;
const STREAM_MS = 280_000;
/** Cada cuánto se mira la base por si el sello se cargó en otro servidor (Vercel corre varios). */
const POLL_MS = 4_000;

const lastEventId = async (userId: number) =>
  (await db.select({ id: max(cardEvents.id) }).from(cardEvents).where(eq(cardEvents.userId, userId)))[0]?.id ?? 0;

/** Canal en vivo (Server-Sent Events): avisa a la billetera cuando cambian sus tarjetas. */
export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return new Response("No autorizado", { status: 401 });
  let seen = await lastEventId(user.id);

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const send = (data: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(data));
        } catch {
          cleanup();
        }
      };
      send("retry: 5000\n\n");
      // Aviso inmediato cuando el sello se cargó en este mismo servidor.
      const off = subscribeUser(user.id, (e) => {
        send(`data: ${JSON.stringify(e)}\n\n`);
        // Que la revisión de la base no lo avise de nuevo.
        lastEventId(user.id).then((id) => (seen = Math.max(seen, id)), () => {});
      });
      // Y, por si se cargó en otro, se revisa la base.
      const poll = setInterval(async () => {
        try {
          const id = await lastEventId(user.id);
          if (id > seen) {
            seen = id;
            send(`data: ${JSON.stringify({ type: "card-updated" })}\n\n`);
          }
        } catch {}
      }, POLL_MS);
      const ping = setInterval(() => send(": ping\n\n"), 25_000);
      const stop = () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      };
      const end = setTimeout(stop, STREAM_MS);
      cleanup = () => {
        closed = true;
        clearInterval(poll);
        clearInterval(ping);
        clearTimeout(end);
        off();
      };
      req.signal.addEventListener("abort", stop);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
