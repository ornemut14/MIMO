/** Planes de suscripción para los negocios. Los precios se configuran desde el admin. */
export const PLANS = {
  basic: {
    name: "Común",
    tagline: "Tu tarjeta de sellos y tu lugar en la app.",
    features: ["Tarjetas y premios ilimitados", "Clientas ilimitadas", "Escáner QR en varios celulares", "Tu logo y tus colores", "Aparecés en Explorar"],
  },
  featured: {
    name: "Destacado",
    tagline: "Todo lo del Común, y arriba de todo en la app.",
    features: [
      "Todo lo del plan Común",
      "Arriba en «Destacados de la semana»",
      "Tarjeta grande con tu marca en Explorar",
      "Sello de negocio destacado",
    ],
  },
} as const;

export type PlanId = keyof typeof PLANS;
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];
export const isPlan = (v: unknown): v is PlanId => typeof v === "string" && v in PLANS;

/** Número de semana del año: los destacados rotan de orden cada semana para que todos tengan su turno arriba. */
export function weekNumber(d = new Date()) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.floor((d.getTime() - start) / (7 * 86_400_000));
}

/** Orden de los destacados para esta semana: mezcla estable (la misma toda la semana, distinta la siguiente). */
export function weeklyOrder<T extends { id: number }>(list: T[], week = weekNumber()) {
  const score = (id: number) => {
    let h = (id * 2654435761 + week * 40503) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  };
  return [...list].sort((a, b) => score(a.id) - score(b.id));
}
