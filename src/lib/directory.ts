import "server-only";
import { and, asc, eq, like, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses, categories, programRewards, programs, subscriptions } from "@/db/schema";

/** Negocios visibles en "Explorar": públicos, con suscripción vigente y algún programa activo. */
export async function listPublicBusinesses(opts: { q?: string; category?: string } = {}) {
  const now = new Date();
  const rows = await db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      name: businesses.name,
      logoPath: businesses.logoPath,
      primaryColor: businesses.primaryColor,
      address: businesses.address,
      category: categories.name,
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
          or (${subscriptions.status} in ('active','past_due') and (${subscriptions.currentPeriodEnd} is null or ${subscriptions.currentPeriodEnd} > ${new Date(now.getTime() - 3 * 86_400_000)}))
        )`,
        opts.q ? like(businesses.name, `%${opts.q.replace(/[%_]/g, "")}%`) : undefined,
        opts.category ? eq(categories.slug, opts.category) : undefined,
      ),
    )
    .orderBy(asc(businesses.name))
    .limit(100);
  return rows.filter((r) => Number(r.programs) > 0);
}

export async function listCategories() {
  return db.select().from(categories).orderBy(asc(categories.sort));
}
