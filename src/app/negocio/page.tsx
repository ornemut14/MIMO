import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq, gte, sql, sum } from "drizzle-orm";
import { ArrowRight, Check, CreditCard, Crown, Gift, Image as ImageIcon, MapPin, ScanLine, Share2 } from "lucide-react";
import { db } from "@/db";
import { businessCustomers, cardEvents, cardRewards, programs, users } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { cn, daysAgo, fmtDate, fmtDateTime, startOfTodayAR } from "@/lib/utils";
import { ButtonLink, Card, Stat } from "@/components/ui";

export const metadata: Metadata = { title: "Inicio" };

export default async function BusinessHome({ searchParams }: PageProps<"/negocio">) {
  const { business, user, subscription } = await requireBusiness();
  const { bienvenida } = await searchParams;
  const startOfDay = startOfTodayAR();
  const monthAgo = daysAgo(30);

  const [[customers], [stampsToday], [stamps30], [pending], [programCount], recent] = await Promise.all([
    db.select({ n: count() }).from(businessCustomers).where(eq(businessCustomers.businessId, business.id)),
    db.select({ n: sum(cardEvents.quantity) }).from(cardEvents).where(and(eq(cardEvents.businessId, business.id), eq(cardEvents.kind, "stamps"), gte(cardEvents.createdAt, startOfDay))),
    db.select({ n: sum(cardEvents.quantity) }).from(cardEvents).where(and(eq(cardEvents.businessId, business.id), eq(cardEvents.kind, "stamps"), gte(cardEvents.createdAt, monthAgo))),
    db.select({ n: count() }).from(cardRewards).where(and(eq(cardRewards.businessId, business.id), eq(cardRewards.status, "unlocked"))),
    db.select({ n: count() }).from(programs).where(and(eq(programs.businessId, business.id), eq(programs.status, "active"))),
    db
      .select({ e: cardEvents, client: users.name, qrCode: users.qrCode })
      .from(cardEvents)
      .innerJoin(users, eq(users.id, cardEvents.userId))
      .where(and(eq(cardEvents.businessId, business.id), sql`${cardEvents.kind} in ('stamps','redeem','joined')`))
      .orderBy(desc(cardEvents.createdAt))
      .limit(8),
  ]);

  const steps = [
    { done: programCount.n > 0, label: "Creá tu tarjeta de sellos", href: "/negocio/programas/nueva", icon: CreditCard },
    { done: !!business.logoPath, label: "Subí tu logo", href: "/negocio/ajustes", icon: ImageIcon },
    { done: !!business.city, label: "Indicá la ciudad de tu local (así te encuentran las clientas cerca)", href: "/negocio/ajustes#ubicacion", icon: MapPin },
    { done: customers.n > 0, label: "Compartí tu link o escaneá a tu primer cliente", href: "/negocio/ajustes#compartir", icon: Share2 },
  ];
  const onboarding = steps.some((s) => !s.done);
  // Promoción de lanzamiento: entró entre los primeros y tiene Destacado gratis durante la prueba.
  const founder = subscription?.status === "trialing" && subscription.plan === "featured" && !!subscription.trialEndsAt && subscription.trialEndsAt > new Date();

  return (
    <div>
      <p className="text-stone-500">{bienvenida ? "¡Bienvenida/o!" : "Hola"}, {user.name.split(" ")[0]}</p>
      <h1 className="font-display text-4xl">{business.name}</h1>

      {founder && (
        <Link
          href="/negocio/suscripcion"
          className="mt-6 flex items-start gap-3 rounded-2xl bg-gold/15 p-4 text-brand-900 ring-1 ring-gold/40 transition hover:bg-gold/20"
        >
          <Crown className="mt-0.5 size-5 shrink-0 text-gold" />
          <span className="text-sm">
            <b className="block text-base">{bienvenida === "destacado" ? "¡Entraste entre los primeros 5 negocios de tu zona!" : "Sos uno de los negocios fundadores"}</b>
            Por el lanzamiento tenés el plan <b>Destacado</b> gratis hasta el {fmtDate(subscription.trialEndsAt)}: tu negocio aparece arriba de todo en tu localidad, en
            «Destacados del mes».
          </span>
        </Link>
      )}

      <Link
        href="/negocio/escanear"
        className="mt-6 flex items-center gap-4 rounded-3xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 p-5 text-cream shadow-xl shadow-brand-900/20 transition active:scale-[.99]"
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-white/15">
          <ScanLine className="size-7" />
        </span>
        <span className="flex-1">
          <b className="block text-lg">Escanear cliente</b>
          <span className="text-sm text-white/75">Cargá sellos o entregá premios en segundos</span>
        </span>
        <ArrowRight className="size-5" />
      </Link>

      {onboarding && (
        <Card className="mt-6">
          <h2 className="font-display text-2xl">Primeros pasos</h2>
          <ul className="mt-3 space-y-1">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-stone-50">
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full",
                      s.done ? "bg-emerald-100 text-emerald-700" : "bg-brand-50 text-brand-600",
                    )}
                  >
                    {s.done ? <Check className="size-4" /> : <s.icon className="size-4" />}
                  </span>
                  <span className={cn("flex-1 text-[15px]", s.done && "text-stone-400 line-through")}>{s.label}</span>
                  {!s.done && <ArrowRight className="size-4 text-stone-400" />}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Clientes" value={customers.n} />
        <Stat label="Sellos hoy" value={Number(stampsToday.n ?? 0)} />
        <Stat label="Sellos (30 días)" value={Number(stamps30.n ?? 0)} />
        <Link href="/negocio/actividad?ver=premios">
          <Stat label="Premios por entregar" value={pending.n} />
        </Link>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-2xl">Últimos movimientos</h2>
        <Link href="/negocio/actividad" className="text-sm font-medium text-brand-700 hover:underline">
          Ver todo
        </Link>
      </div>
      <Card className="mt-3 divide-y divide-stone-100 p-0">
        {recent.map(({ e, client, qrCode }) => (
          <Link key={e.id} href={`/negocio/clientes/${qrCode}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full text-sm font-bold",
                e.kind === "redeem" ? "bg-gold/20 text-brand-700" : "bg-brand-50 text-brand-700",
              )}
            >
              {e.kind === "redeem" ? <Gift className="size-4" /> : e.kind === "joined" ? "+" : `+${e.quantity}`}
            </span>
            <span className="flex-1 text-sm">
              <b>{client}</b>{" "}
              <span className="text-stone-500">
                {e.kind === "redeem" ? `recibió: ${e.note}` : e.kind === "joined" ? "se sumó a tu programa" : e.quantity === 1 ? "sumó 1 sello" : `sumó ${e.quantity} sellos`}
              </span>
            </span>
            <span className="text-xs text-stone-400">{fmtDateTime(e.createdAt)}</span>
          </Link>
        ))}
        {recent.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-stone-500">
            Todavía no hay movimientos.
            <div className="mt-4">
              <ButtonLink href="/negocio/escanear" size="sm">
                Escanear mi primer cliente
              </ButtonLink>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
