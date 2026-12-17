import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { pageViews } from "@/db/schema";
import { getMembership, getUser } from "@/lib/auth";

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i;
const VISITOR_COOKIE = "vid";

/** Registra una visita (la manda components/tracker.tsx al cambiar de página). */
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  const body = (await req.json().catch(() => ({}))) as { path?: unknown; ref?: unknown };
  const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path.split("?")[0].slice(0, 200) : null;
  if (!path) return new Response(null, { status: 204 });

  const jar = await cookies();
  let visitorId = jar.get(VISITOR_COOKIE)?.value;
  if (!visitorId || !/^[a-f0-9]{32}$/.test(visitorId)) {
    visitorId = randomBytes(16).toString("hex");
    jar.set(VISITOR_COOKIE, visitorId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }

  const user = await getUser();
  const membership = user && !user.isSuperadmin ? await getMembership(user.id) : null;
  const role = !user ? "guest" : user.isSuperadmin ? "admin" : membership ? "business" : "client";
  const province = (membership?.business.province ?? user?.province) || null;
  const device = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";

  // Solo el sitio de origen (instagram.com, google.com…), nunca la URL completa.
  let referrer: string | null = null;
  if (typeof body.ref === "string" && body.ref) {
    try {
      const host = new URL(body.ref).hostname.replace(/^www\./, "");
      if (host && host !== new URL(req.url).hostname) referrer = host.slice(0, 120);
    } catch {}
  }

  const now = new Date();
  // Día en hora argentina (UTC-3), para que las visitas de la noche no caigan en el día siguiente.
  const day = new Date(now.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
  await db.insert(pageViews).values({ day, visitorId, userId: user?.id ?? null, role, path, province, device, referrer });
  return new Response(null, { status: 204 });
}
