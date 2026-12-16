import { brandIcon } from "@/lib/brand-icon";

export async function GET(req: Request, ctx: RouteContext<"/pwa-icon/[size]">) {
  const { size } = await ctx.params;
  const px = Math.min(Math.max(Number(size) || 192, 48), 1024);
  const maskable = new URL(req.url).searchParams.has("maskable");
  const res = brandIcon(px, { maskable });
  res.headers.set("Cache-Control", "public, max-age=86400");
  return res;
}
