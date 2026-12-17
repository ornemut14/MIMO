import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** Íconos PWA generados a partir del logo de MIMO (public/icons). */
export async function GET(req: Request, ctx: RouteContext<"/pwa-icon/[size]">) {
  const { size } = await ctx.params;
  const px = Math.min(Math.max(Number(size) || 192, 48), 1024);
  const maskable = new URL(req.url).searchParams.has("maskable");
  const file = maskable ? "icon-maskable-512.png" : px <= 192 ? "icon-192.png" : "icon-512.png";
  const bytes = await readFile(path.join(process.cwd(), "public", "icons", file));
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
