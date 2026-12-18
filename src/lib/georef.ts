import "server-only";
import { provinceName } from "./provinces";
import { isInArgentina, provinceSlugFromName } from "./geo";

/**
 * Georef: el servicio de normalización de datos geográficos del Estado argentino
 * (https://apis.datos.gob.ar/georef). Gratis y sin clave. Si no responde, devolvemos
 * vacío: la ubicación es una ayuda y nunca debe trabar un registro.
 */
const BASE = "https://apis.datos.gob.ar/georef/api";

export type Locality = { name: string; department: string | null; lat: number; lng: number };

async function get<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const url = `${BASE}/${path}?${new URLSearchParams(params)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), next: { revalidate: 60 * 60 * 24 * 7 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

type GeorefLocality = { nombre: string; departamento?: { nombre?: string | null } | null; centroide: { lat: number; lon: number } };

const SMALL = new Set(["de", "del", "la", "las", "los", "el", "y", "e"]);
/** «SAN JOSE DE JACHAL» → «San José de Jáchal» (las preposiciones van en minúscula). */
const toTitle = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s(-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/ (\p{Lu}\p{Ll}*)/gu, (m, w: string) => (SMALL.has(w.toLowerCase()) ? ` ${w.toLowerCase()}` : m));

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Todas las localidades de una provincia (Buenos Aires, la más grande, tiene ~1.100). Se guardan una semana. */
async function provinceLocalities(provinceSlug: string): Promise<Locality[]> {
  const province = provinceName(provinceSlug);
  if (!province) return [];
  const data = await get<{ localidades: GeorefLocality[] }>("localidades", {
    provincia: province,
    campos: "nombre,departamento.nombre,centroide",
    max: "5000",
  });
  const seen = new Set<string>();
  const out: Locality[] = [];
  for (const l of data?.localidades ?? []) {
    const p = { lat: l.centroide.lat, lng: l.centroide.lon };
    const key = fold(`${l.nombre}|${l.departamento?.nombre ?? ""}`);
    if (!isInArgentina(p) || seen.has(key)) continue;
    seen.add(key);
    out.push({ name: toTitle(l.nombre), department: l.departamento?.nombre ? toTitle(l.departamento.nombre) : null, ...p });
  }
  return out;
}

/**
 * Localidades de una provincia que coinciden con lo que se escribió, sin importar acentos ni mayúsculas.
 * Primero las que empiezan igual, después las que tienen una palabra que empieza igual, después el resto.
 */
export async function searchLocalities(provinceSlug: string, q: string, max = 8): Promise<Locality[]> {
  const needle = fold(q.slice(0, 60));
  if (needle.length < 2) return [];
  const rank = (name: string) => {
    const n = fold(name);
    if (n === needle) return 0;
    if (n.startsWith(needle)) return 1;
    if (n.includes(` ${needle}`)) return 2;
    return n.includes(needle) ? 3 : -1;
  };
  return (await provinceLocalities(provinceSlug))
    .map((l) => ({ l, r: rank(l.name) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.l.name.localeCompare(b.l.name, "es"))
    .slice(0, max)
    .map((x) => x.l);
}

/** La primera localidad que coincide con el nombre (para guardar las coordenadas de una ciudad escrita a mano). */
export async function findLocality(provinceSlug: string, city: string) {
  const list = await searchLocalities(provinceSlug, city, 5);
  const n = fold(city);
  return list.find((l) => fold(l.name) === n) ?? list[0] ?? null;
}

/** De coordenadas a ciudad y provincia (para «usar mi ubicación» y «Cerca mío»). */
export async function locate(lat: number, lng: number) {
  if (!isInArgentina({ lat, lng })) return null;
  const data = await get<{
    ubicacion: { provincia?: { nombre?: string | null }; municipio?: { nombre?: string | null }; departamento?: { nombre?: string | null } };
  }>("ubicacion", { lat: String(lat), lon: String(lng) });
  const u = data?.ubicacion;
  const province = provinceSlugFromName(u?.provincia?.nombre);
  if (!u || !province) return null;
  const city = u.municipio?.nombre ?? u.departamento?.nombre ?? null;
  return { province, city: city ? toTitle(city) : null };
}

/**
 * Lo que manda el formulario de ubicación → lo que se guarda.
 * Con coordenadas válidas, se usan tal cual (vienen de la lista o del GPS del local);
 * con la ciudad escrita a mano, se buscan las del centro de esa ciudad.
 */
export async function resolveLocation(input: { province: string; city?: string | null; lat?: unknown; lng?: unknown }) {
  const city = input.city?.trim().slice(0, 120) || null;
  const p = { lat: Number(input.lat), lng: Number(input.lng) };
  if (!city) return { city: null, lat: null, lng: null };
  if (input.lat !== "" && input.lng !== "" && input.lat != null && input.lng != null && isInArgentina(p)) return { city, ...p };
  const found = await findLocality(input.province, city);
  return found ? { city: found.name, lat: found.lat, lng: found.lng } : { city, lat: null, lng: null };
}
