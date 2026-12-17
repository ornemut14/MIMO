/** Provincias de Argentina (slug estable para guardar en la base). */
export const PROVINCES = [
  { slug: "buenos-aires", name: "Buenos Aires" },
  { slug: "caba", name: "Ciudad Autónoma de Buenos Aires" },
  { slug: "catamarca", name: "Catamarca" },
  { slug: "chaco", name: "Chaco" },
  { slug: "chubut", name: "Chubut" },
  { slug: "cordoba", name: "Córdoba" },
  { slug: "corrientes", name: "Corrientes" },
  { slug: "entre-rios", name: "Entre Ríos" },
  { slug: "formosa", name: "Formosa" },
  { slug: "jujuy", name: "Jujuy" },
  { slug: "la-pampa", name: "La Pampa" },
  { slug: "la-rioja", name: "La Rioja" },
  { slug: "mendoza", name: "Mendoza" },
  { slug: "misiones", name: "Misiones" },
  { slug: "neuquen", name: "Neuquén" },
  { slug: "rio-negro", name: "Río Negro" },
  { slug: "salta", name: "Salta" },
  { slug: "san-juan", name: "San Juan" },
  { slug: "san-luis", name: "San Luis" },
  { slug: "santa-cruz", name: "Santa Cruz" },
  { slug: "santa-fe", name: "Santa Fe" },
  { slug: "santiago-del-estero", name: "Santiago del Estero" },
  { slug: "tierra-del-fuego", name: "Tierra del Fuego" },
  { slug: "tucuman", name: "Tucumán" },
] as const;

export const PROVINCE_SLUGS = PROVINCES.map((p) => p.slug) as [string, ...string[]];

export function isProvinceSlug(value: unknown): value is (typeof PROVINCES)[number]["slug"] {
  return typeof value === "string" && PROVINCES.some((p) => p.slug === value);
}

export function provinceName(slug: string | null | undefined) {
  return PROVINCES.find((p) => p.slug === slug)?.name ?? null;
}
