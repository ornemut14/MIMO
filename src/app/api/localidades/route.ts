import { NextResponse, type NextRequest } from "next/server";
import { locate, searchLocalities } from "@/lib/georef";
import { isProvinceSlug } from "@/lib/provinces";
import { clientIp, tooMany } from "@/lib/rate-limit";

/**
 * Ayuda para elegir la ciudad del negocio:
 * - `?provincia=san-juan&q=riva` → localidades que coinciden.
 * - `?lat=-31.53&lng=-68.59` → ciudad y provincia de ese punto («usar mi ubicación»).
 */
export async function GET(req: NextRequest) {
  if (tooMany(`localidades:${await clientIp()}`, 120, 60_000)) return NextResponse.json({ error: "Demasiados pedidos." }, { status: 429 });
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  if (sp.has("lat") && sp.has("lng")) {
    return NextResponse.json({ place: await locate(lat, lng) });
  }
  const province = sp.get("provincia");
  const q = sp.get("q") ?? "";
  if (!isProvinceSlug(province)) return NextResponse.json({ localities: [] });
  return NextResponse.json({ localities: await searchLocalities(province, q) });
}
