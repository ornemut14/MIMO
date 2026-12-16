import "server-only";
import { headers } from "next/headers";

// Límite de intentos en memoria (alcanza para un solo servidor).
const g = globalThis as unknown as { __rl?: Map<string, { count: number; reset: number }> };
const buckets = (g.__rl ??= new Map());

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

/** Devuelve true si se superó el límite de `max` intentos cada `windowMs`. */
export function tooMany(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return false;
  }
  b.count++;
  return b.count > max;
}
