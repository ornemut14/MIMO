/** Planes de suscripción para los negocios. Los precios se configuran desde el admin. */
export const FEATURED_LIMIT = 5;

export const PLANS = {
  basic: {
    name: "Común",
    tagline: "Tu tarjeta de sellos y tu lugar en la app.",
    features: ["Tarjetas y premios ilimitados", "Clientas ilimitadas", "Escáner QR en varios celulares", "Tu logo y tus colores", "Aparecés en Explorar"],
  },
  featured: {
    name: "Destacado",
    tagline: "Todo lo del Común, y un lugar entre los 5 destacados del mes en tu localidad.",
    features: [
      "Todo lo del plan Común",
      "Cupo exclusivo: solo 5 negocios por mes en tu localidad",
      "Arriba en «Destacados del mes»",
      "Tarjeta grande con tu marca en Explorar",
      "Sello de negocio destacado",
    ],
  },
} as const;

export type PlanId = keyof typeof PLANS;
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];
export const isPlan = (v: unknown): v is PlanId => typeof v === "string" && v in PLANS;

/** Franja de rotación: los destacados cambian de orden cada 6 horas (4 veces por día). */
export const ROTATION_HOURS = 6;

export function featuredRotationSlot(d = new Date()) {
  return Math.floor(d.getTime() / (ROTATION_HOURS * 3_600_000));
}

/** Orden de los destacados para esta franja: rota seguido y es estable dentro de la misma franja. */
export function featuredOrder<T extends { id: number }>(list: T[], slot = featuredRotationSlot()) {
  const score = (id: number) => {
    let h = (id * 2654435761 + slot * 40503) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  };
  return [...list].sort((a, b) => score(a.id) - score(b.id));
}
