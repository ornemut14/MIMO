import "server-only";
import { and, asc, eq, like, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses, categories, programRewards, programs, subscriptions } from "@/db/schema";
import { FEATURED_LIMIT, featuredOrder } from "./plans";
import { syncFeaturedQueue } from "./featured";
import { distanceKm, type LatLng } from "./geo";

/**
 * Negocios visibles en "Explorar": públicos, con suscripción vigente y algún programa activo.
 * Separa los del plan Destacado (con el pago al día o en la prueba de la promoción de lanzamiento),
 * que van arriba y rotan de orden varias veces al día.
 * Con `near` («Cerca mío») todo se ordena por distancia (la página pasa como provincia la de la clienta).
 */
export async function listPublicBusinesses(opts: { q?: string; category?: string; province?: string; near?: LatLng | null } = {}) {
  const now = new Date();
  // Aprovecha cada visita al directorio para liberar cupos vencidos y avisar al siguiente de la lista.
  await syncFeaturedQueue(now);
  const grace = new Date(now.getTime() - 3 * 86_400_000);
  const paidUp = sql`((${subscriptions.status} = 'active' and (${subscriptions.currentPeriodEnd} is null or ${subscriptions.currentPeriodEnd} > ${grace}))
    or (${subscriptions.status} = 'canceled' and ${subscriptions.currentPeriodEnd} > ${now}))`;
  const rows = await db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      name: businesses.name,
      logoPath: businesses.logoPath,
      primaryColor: businesses.primaryColor,
      address: businesses.address,
      province: businesses.province,
      city: businesses.city,
      lat: businesses.lat,
      lng: businesses.lng,
      category: categories.name,
      featured: sql<number>`(${subscriptions.plan} = 'featured' and (${paidUp} or (${subscriptions.status} = 'trialing' and ${subscriptions.trialEndsAt} > ${now})))`,
      categorySlug: categories.slug,
      programs: sql<number>`(select count(*) from ${programs} p where p.business_id = ${businesses.id} and p.status = 'active' and p.is_public = 1)`,
      firstReward: sql<string | null>`(
        select r.title from ${programRewards} r join ${programs} p on p.id = r.program_id
        where p.business_id = ${businesses.id} and p.status = 'active' and p.is_public = 1 and r.archived = 0
        order by r.stamps_required asc limit 1)`,
    })
    .from(businesses)
    .leftJoin(categories, eq(categories.id, businesses.categoryId))
    .innerJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
    .where(
      and(
        eq(businesses.isPublic, true),
        sql`(
          (${subscriptions.status} = 'trialing' and ${subscriptions.trialEndsAt} > ${now})
          or (${subscriptions.status} = 'past_due' and ${subscriptions.currentPeriodEnd} > ${grace})
          or ${paidUp}
        )`,
        opts.q ? like(businesses.name, `%${opts.q.replace(/[%_]/g, "")}%`) : undefined,
        opts.category ? eq(categories.slug, opts.category) : undefined,
        opts.province ? eq(businesses.province, opts.province) : undefined,
      ),
    )
    .orderBy(
      ...(opts.near
        ? // Los más cercanos primero (aproximación plana, alcanza para ordenar); los que no cargaron ciudad, al final.
          [
            sql`${businesses.lat} is null`,
            sql`pow(${businesses.lat} - ${opts.near.lat}, 2) + pow((${businesses.lng} - ${opts.near.lng}) * ${Math.cos((opts.near.lat * Math.PI) / 180)}, 2)`,
          ]
        : [sql`${subscriptions.plan} = 'featured' desc`, asc(businesses.name)]),
    )
    .limit(150);
  const near = opts.near;
  const visible = rows
    .filter((r) => Number(r.programs) > 0)
    .map(({ lat, lng, ...r }) => ({
      ...r,
      featured: Number(r.featured) === 1,
      distanceKm: near && lat != null && lng != null ? distanceKm(near, { lat, lng }) : null,
    }));
  const featured = visible.filter((r) => r.featured);
  // Cupo: hasta 5 destacados por localidad (o por provincia si no hay ciudad cargada).
  const key = (r: (typeof featured)[number]) => `${(r.province ?? "").toLowerCase()}|${(r.city ?? "").trim().toLowerCase() || "*"}`;
  const byZone = new Map<string, typeof featured>();
  for (const r of featured) {
    const k = key(r);
    const arr = byZone.get(k) ?? [];
    arr.push(r);
    byZone.set(k, arr);
  }
  const capped: typeof featured = [];
  for (const arr of byZone.values()) {
    const ordered = near ? arr : featuredOrder(arr);
    capped.push(...ordered.slice(0, FEATURED_LIMIT));
  }
  const cappedIds = new Set(capped.map((r) => r.id));
  return {
    // Cerca mío: los destacados también van del más cercano al más lejano.
    featured: near ? capped : featuredOrder(capped),
    others: visible.filter((r) => !r.featured || !cappedIds.has(r.id)),
  };
}

export async function listCategories() {
  return db.select().from(categories).orderBy(asc(categories.sort));
}
