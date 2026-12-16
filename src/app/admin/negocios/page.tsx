import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq, like, sql } from "drizzle-orm";
import { Search } from "lucide-react";
import { db } from "@/db";
import { businessCustomers, businessMembers, businesses, categories, subscriptions, users } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { subscriptionAccess } from "@/lib/subscription";
import { fmtDate } from "@/lib/utils";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Negocios" };

export default async function AdminBusinesses({ searchParams }: PageProps<"/admin/negocios">) {
  await requireSuperadmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60).replace(/[%_]/g, "") : "";
  const rows = await db
    .select({
      b: businesses,
      category: categories.name,
      sub: subscriptions,
      owner: users.email,
      customers: sql<number>`(select count(*) from ${businessCustomers} bc where bc.business_id = ${businesses.id})`,
    })
    .from(businesses)
    .leftJoin(categories, eq(categories.id, businesses.categoryId))
    .leftJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
    .leftJoin(businessMembers, sql`${businessMembers.businessId} = ${businesses.id} and ${businessMembers.role} = 'owner'`)
    .leftJoin(users, eq(users.id, businessMembers.userId))
    .where(q ? like(businesses.name, `%${q}%`) : undefined)
    .orderBy(desc(businesses.createdAt))
    .limit(500);

  return (
    <div>
      <PageHeader title="Negocios" subtitle={`${rows.length} registrados`} />
      <form className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-stone-400" />
        <input name="q" defaultValue={q} placeholder="Buscar negocio" className="input pl-11" />
      </form>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-stone-200 text-left text-xs uppercase tracking-wider text-stone-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Negocio</th>
              <th className="px-4 py-3 font-semibold">Dueño</th>
              <th className="px-4 py-3 font-semibold">Alta</th>
              <th className="px-4 py-3 text-right font-semibold">Clientes</th>
              <th className="px-4 py-3 font-semibold">Suscripción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map(({ b, category, sub, owner, customers }) => {
              const a = subscriptionAccess(sub);
              return (
                <tr key={b.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/negocios/${b.id}`} className="font-semibold hover:text-brand-700">
                      {b.name}
                    </Link>
                    <span className="block text-xs text-stone-500">
                      {category}
                      {sub?.plan === "featured" && <span className="ml-1.5 font-semibold text-brand-600">· Destacado</span>}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{owner}</td>
                  <td className="px-4 py-3 text-stone-600">{fmtDate(b.createdAt)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{customers}</td>
                  <td className="px-4 py-3">
                    <Badge tone={a.tone}>{a.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
