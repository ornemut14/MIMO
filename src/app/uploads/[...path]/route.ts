import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOADS_DIR } from "@/lib/uploads";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };

/** Sirve los logos subidos (están fuera de /public para que funcionen en producción). */
export async function GET(_: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const parts = (await ctx.params).path;
  const full = path.resolve(/*turbopackIgnore: true*/ UPLOADS_DIR, ...parts);
  const type = TYPES[path.extname(full).toLowerCase()];
  if (!full.startsWith(UPLOADS_DIR + path.sep) || !type) return new Response("No encontrado", { status: 404 });
  try {
    const data = await readFile(full);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        // El nombre del archivo cambia con cada subida: se puede cachear para siempre.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
