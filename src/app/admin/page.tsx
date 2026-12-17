import Link from "next/link";
import type { Metadata } from "next";
import { count, desc, eq, gte, sum } from "drizzle-orm";
import { db } from "@/db";
import { businesses, cardEvents, categories, payments, subscriptions, users } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { syncFeaturedQueue } from "@/lib/featured";
import { subscriptionAccess } from "@/lib/subscription";
import { daysAgo, fmtDate, fmtMoney } from "@/lib/utils";
import { Badge, Card, PageHeader, Stat } from "@/components/ui";

export const metadata: Metadata = { title: "Administración" };

export default async function AdminHome() {
  await requireSuperadmin();
  await syncFeaturedQueue();
  const monthAgo = daysAgo(30);
  const [subs, [userCount], [revenue], [stamps], latest] = await Promise.all([
    db.select().from(subscriptions),
    db.select({ n: count() }).from(users),
    db.select({ n: sum(payments.amount) }).from(payments).where(gte(payments.createdAt, monthAgo)),
    db.select({ n: sum(cardEvents.quantity) }).from(cardEvents).where(gte(cardEvents.createdAt, monthAgo)),
    db
      .select({ b: businesses, category: categories.name, sub: subscriptions })
      .from(businesses)
      .leftJoin(categories, eq(categories.id, businesses.categoryId))
      .leftJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
      .orderBy(desc(businesses.createdAt))
      .limit(8),
  ]);
  const states = subs.map((s) => ({ s, a: subscriptionAccess(s) }));
  const paying = states.filter((x) => x.s.status === "active" && x.a.active).length;
  const trial = states.filter((x) => x.s.status === "trialing" && x.a.active).length;
  const inactive = states.filter((x) => !x.a.active).length;

  return (
    <div>
      <PageHeader title="Resumen" subtitle="Cómo va la plataforma." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Negocios pagando" value={paying} />
        <Stat label="En prueba gratis" value={trial} />
        <Stat label="Vencidos o suspendidos" value={inactive} />
        <Stat label="Ingresos (30 días)" value={fmtMoney(Number(revenue.n ?? 0))} />
        <Stat label="Usuarios" value={userCount.n} />
        <Stat label="Sellos cargados (30 días)" value={Number(stamps.n ?? 0)} />
      </div>

      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="font-display text-2xl">Últimos negocios registrados</h2>
        <Link href="/admin/negocios" className="text-sm font-medium text-brand-700 hover:underline">
          Ver todos
        </Link>
      </div>
      <Card className="divide-y divide-stone-100 p-0">
        {latest.map(({ b, category, sub }) => {
          const a = subscriptionAccess(sub);
          return (
            <Link key={b.id} href={`/admin/negocios/${b.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
              <span className="flex-1">
                <b className="block text-sm">{b.name}</b>
                <span className="text-xs text-stone-500">
                  {category} · alta {fmtDate(b.createdAt)}
                </span>
              </span>
              <Badge tone={a.tone}>{a.label}</Badge>
            </Link>
          );
        })}
        {latest.length === 0 && <p className="px-4 py-8 text-center text-sm text-stone-500">Todavía no se registró ningún negocio.</p>}
      </Card>
    </div>
  );
}
