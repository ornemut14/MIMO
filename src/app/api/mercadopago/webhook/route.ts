import { handleNotification, mercadoPagoEnabled, validSignature } from "@/lib/mercadopago";
import { logError } from "@/lib/monitor";
import { syncFeaturedQueue } from "@/lib/featured";

/** Avisos de Mercado Pago (configurar esta URL en el panel de desarrolladores de MP). */
export async function POST(req: Request) {
  if (!mercadoPagoEnabled()) return new Response("Mercado Pago no configurado", { status: 503 });
  const url = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { type?: string; data?: { id?: string } };
  const type = body.type ?? url.searchParams.get("type") ?? "";
  const id = url.searchParams.get("data.id") ?? body.data?.id ?? "";
  if (!id) return new Response("ok");
  if (!validSignature(req, id)) return new Response("Firma inválida", { status: 401 });
  try {
    await handleNotification(type, id);
    // Si se canceló o venció un plan Destacado, libera el lugar y avisa al siguiente de la lista.
    await syncFeaturedQueue();
  } catch (e) {
    await logError("mercadopago", e, { path: `webhook ${type} ${id}` });
    return new Response("Error", { status: 500 }); // MP reintenta
  }
  return new Response("ok");
}
