/**
 * Ubicación: distancias y formato. Sin dependencias del servidor, así lo usan
 * también los componentes del navegador.
 */
import { PROVINCES } from "./provinces";

export type LatLng = { lat: number; lng: number };

/** Argentina entra holgada en esta caja (incluye Tierra del Fuego). */
export function isInArgentina(p: Partial<LatLng>): p is LatLng {
  return (
    typeof p.lat === "number" &&
    typeof p.lng === "number" &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat > -56 &&
    p.lat < -21 &&
    p.lng > -74 &&
    p.lng < -53
  );
}

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanceKm(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** «a 450 m», «a 2,3 km», «a 18 km». */
export function fmtDistance(km: number) {
  const meters = Math.max(100, Math.round((km * 1000) / 50) * 50);
  if (meters < 1000) return `a ${meters} m`;
  if (km < 10) return `a ${km.toFixed(1).replace(".", ",")} km`;
  return `a ${Math.round(km).toLocaleString("es-AR")} km`;
}

/** Coordenadas de la URL de «Cerca mío» (`?cerca=-31.532,-68.597`). */
export function parseNear(value: unknown): LatLng | null {
  if (typeof value !== "string") return null;
  const [lat, lng] = value.split(",").map(Number);
  const p = { lat, lng };
  return isInArgentina(p) ? p : null;
}

/** Redondea a ~100 m: suficiente para ordenar y no deja la ubicación exacta en la URL. */
export const roundCoord = (n: number) => Math.round(n * 1000) / 1000;

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Nombre de provincia de Georef («Tierra del Fuego, Antártida e Islas…») → slug nuestro. */
export function provinceSlugFromName(name: string | null | undefined) {
  if (!name) return null;
  const n = normalize(name);
  const exact = PROVINCES.find((p) => normalize(p.name) === n);
  if (exact) return exact.slug;
  return PROVINCES.find((p) => n.startsWith(normalize(p.name)))?.slug ?? null;
}
