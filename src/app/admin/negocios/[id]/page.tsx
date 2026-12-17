import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { count, desc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { db } from "@/db";
import { businessCustomers, businessMembers, businesses, cards, categories, payments, programs, subscriptions, users } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { showsAsFeatured, subscriptionAccess } from "@/lib/subscription";
import { getBusinessWaitlist } from "@/lib/featured";
import { PLANS } from "@/lib/plans";
import { fmtDate, fmtMoney } from "@/lib/utils";
import { Badge, Card, PageHeader, Stat } from "@/components/ui";
import { AdminSubscriptionActions } from "@/components/admin-subscription-actions";

export const metadata: Metadata = { title: "Negocio" };

export default async function AdminBusiness({ params }: PageProps<"/admin/negocios/[id]">) {
  await requireSuperadmin();
  const id = Number((await params).id);
  const [row] = await db
    .select({ b: businesses, category: categories.name, sub: subscriptions })
    .from(businesses)
    .leftJoin(categories, eq(categories.id, businesses.categoryId))
    .leftJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
    .where(eq(businesses.id, id));
  if (!row) notFound();
  const { b, sub } = row;

  const [team, [customers], [progCount], [cardCount], pays, waitRow] = await Promise.all([
    db
      .select({ name: users.name, email: users.email, phone: users.phone, role: businessMembers.role })
      .from(businessMembers)
      .innerJoin(users, eq(users.id, businessMembers.userId))
      .where(eq(businessMembers.businessId, id)),
    db.select({ n: count() }).from(businessCustomers).where(eq(businessCustomers.businessId, id)),
    db.select({ n: count() }).from(programs).where(eq(programs.businessId, id)),
    db.select({ n: count() }).from(cards).where(eq(cards.businessId, id)),
    db.select().from(payments).where(eq(payments.businessId, id)).orderBy(desc(payments.createdAt)).limit(50),
    getBusinessWaitlist(id),
  ]);
  const a = subscriptionAccess(sub);

  return (
    <div className="max-w-4xl">
      <Link href="/admin/negocios" className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" /> Negocios
      </Link>
      <PageHeader
        title={b.name}
        subtitle={`${row.category ?? "Sin rubro"} · alta ${fmtDate(b.createdAt)}`}
        action={
          <Link href={`/n/${b.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
            Ver página pública <ExternalLink className="size-3.5" />
          </Link>
        }
      />
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Clientes" value={customers.n} />
        <Stat label="Tarjetas creadas" value={progCount.n} />
        <Stat label="Tarjetas de clientes" value={cardCount.n} />
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Suscripción</h2>
          <Badge tone={a.tone}>{a.label}</Badge>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-stone-500">Plan</dt>
            <dd className="font-medium">
              {PLANS[sub?.plan ?? "basic"].name}
              {sub?.amount && <span className="text-stone-500"> · {fmtMoney(sub.amount)}/mes</span>}
            </dd>
          </div>
          <div>
            <dt className="text-stone-500">Estado</dt>
            <dd className="font-medium">{sub?.status === "active" && sub.providerRef ? "Débito automático" : a.label}</dd>
          </div>
          <div>
            <dt className="text-stone-500">En Destacados</dt>
            <dd className="font-medium">{showsAsFeatured(sub ?? null) ? "Sí" : "No"}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Fin de la prueba</dt>
            <dd className="font-medium">{fmtDate(sub?.trialEndsAt)}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Pagado hasta</dt>
            <dd className="font-medium">{fmtDate(sub?.currentPeriodEnd)}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Mercado Pago</dt>
            <dd className="font-medium">{sub?.providerRef ? "Vinculado" : "No"}</dd>
          </div>
          {waitRow && (
            <div>
              <dt className="text-stone-500">Lista de prioridad Destacado</dt>
              <dd className="font-medium">
                {waitRow.status === "waiting"
                  ? `En espera${waitRow.position ? ` · puesto #${waitRow.position}` : ""}`
                  : waitRow.status === "notified" && waitRow.offerActive
                    ? `Lugar ofrecido hasta ${fmtDate(waitRow.offerExpiresAt)}`
                    : waitRow.status === "claimed"
                      ? "Ya es Destacado"
                      : waitRow.status === "expired"
                        ? "Oferta vencida"
                        : "Cancelada"}
              </dd>
            </div>
          )}
        </dl>
        <AdminSubscriptionActions businessId={b.id} suspended={sub?.status === "suspended"} plan={sub?.plan ?? "basic"} />
      </Card>

      <Card className="mt-6">
        <h2 className="mb-3 font-display text-2xl">Equipo</h2>
        <ul className="divide-y divide-stone-100 text-sm">
          {team.map((m) => (
            <li key={m.email} className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <b>{m.name}</b> · {m.email} {m.phone && `· ${m.phone}`}
              </span>
              <Badge tone={m.role === "owner" ? "info" : "muted"}>{m.role === "owner" ? "Dueño" : "Equipo"}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6">
        <h2 className="mb-3 font-display text-2xl">Pagos</h2>
        {pays.length === 0 ? (
          <p className="text-sm text-stone-500">Sin pagos registrados.</p>
        ) : (
          <ul className="divide-y divide-stone-100 text-sm">
            {pays.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>{fmtDate(p.createdAt)}</span>
                <span className="text-stone-500">{p.provider === "manual" ? p.note : "Mercado Pago"}</span>
                <span className="font-medium">{fmtMoney(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
