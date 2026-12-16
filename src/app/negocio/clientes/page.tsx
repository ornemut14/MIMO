import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { ChevronRight, Search, Users } from "lucide-react";
import { db } from "@/db";
import { businessCustomers, cardRewards, cards, users } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { fmtDate } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientsPage({ searchParams }: PageProps<"/negocio/clientes">) {
  const { business } = await requireBusiness();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60).replace(/[%_]/g, "") : "";

  const rows = await db
    .select({
      name: users.name,
      phone: users.phone,
      qrCode: users.qrCode,
      joinedAt: businessCustomers.joinedAt,
      lastVisitAt: businessCustomers.lastVisitAt,
      stamps: sql<number>`(select coalesce(sum(c.stamps),0) from ${cards} c where c.user_id = ${users.id} and c.business_id = ${business.id} and c.status = 'active')`,
      pending: sql<number>`(select count(*) from ${cardRewards} r where r.user_id = ${users.id} and r.business_id = ${business.id} and r.status = 'unlocked')`,
    })
    .from(businessCustomers)
    .innerJoin(users, eq(users.id, businessCustomers.userId))
    .where(
      and(
        eq(businessCustomers.businessId, business.id),
        q ? or(like(users.name, `%${q}%`), like(users.phone, `%${q}%`), like(users.email, `%${q}%`)) : undefined,
      ),
    )
    .orderBy(desc(sql`coalesce(${businessCustomers.lastVisitAt}, ${businessCustomers.joinedAt})`))
    .limit(200);

  return (
    <div>
      <PageHeader title="Clientes" subtitle={`${rows.length}${rows.length === 200 ? "+" : ""} ${rows.length === 1 ? "cliente" : "clientes"}`} />
      <form className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-stone-400" />
        <input name="q" defaultValue={q} placeholder="Buscar por nombre, celular o email" className="input h-12 pl-11" />
      </form>

      {rows.length === 0 ? (
        <Empty icon={<Users className="size-8" />} title={q ? "Sin resultados" : "Todavía no tenés clientes"}>
          {!q && "Aparecen acá cuando les cargás el primer sello o se suman desde tu link."}
        </Empty>
      ) : (
        <div className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
          {rows.map((r) => (
            <Link key={r.qrCode} href={`/negocio/clientes/${r.qrCode}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700">
                {r.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.name}</span>
                <span className="block truncate text-sm text-stone-500">
                  {r.lastVisitAt ? `Última visita ${fmtDate(r.lastVisitAt)}` : `Se sumó el ${fmtDate(r.joinedAt)}`}
                  {r.phone && ` · ${r.phone}`}
                </span>
              </span>
              <span className="text-right text-sm">
                <span className="block font-semibold tabular-nums">{Number(r.stamps)} sellos</span>
                {Number(r.pending) > 0 && <span className="text-xs font-semibold text-[#b07f22]">{r.pending} premio por entregar</span>}
              </span>
              <ChevronRight className="size-4 text-stone-300" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
