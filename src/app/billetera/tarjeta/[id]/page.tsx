import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, Gift, Lock, MapPin, PartyPopper } from "lucide-react";
import { db } from "@/db";
import { cardEvents, cards } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getCardsForUser } from "@/lib/loyalty";
import { cardProps } from "@/lib/views";
import { fmtDate, fmtDateTime, cn } from "@/lib/utils";
import { StampCard } from "@/components/stamp-card";
import { Badge, Card } from "@/components/ui";

export const metadata: Metadata = { title: "Tarjeta" };

const EVENT_TEXT = {
  stamps: (q: number) => (q === 1 ? "+1 sello" : `+${q} sellos`),
  adjust: (q: number) => `Ajuste: ${q > 0 ? "+" : ""}${q} sellos`,
  redeem: () => "Premio entregado",
  completed: () => "¡Tarjeta completa!",
  renewed: () => "Empezó una tarjeta nueva",
  joined: () => "Te sumaste al programa",
};

export default async function CardPage({ params, searchParams }: PageProps<"/billetera/tarjeta/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  const { nueva } = await searchParams;

  const [own] = await db.select().from(cards).where(and(eq(cards.id, id), eq(cards.userId, user.id)));
  if (!own) notFound();

  const all = await getCardsForUser(user.id, { businessId: own.businessId, includeHistory: true });
  const view = all.find((c) => c.card.id === id)!;
  const history = all.filter((c) => c.program.id === own.programId && c.card.id !== id);
  const events = await db
    .select()
    .from(cardEvents)
    .where(and(eq(cardEvents.cardId, id), eq(cardEvents.userId, user.id)))
    .orderBy(desc(cardEvents.createdAt))
    .limit(50);

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/billetera" className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" /> Mis tarjetas
      </Link>

      {nueva && (
        <div className="animate-pop mb-4 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800 ring-1 ring-emerald-200">
          <PartyPopper className="size-5" />
          <p className="text-sm font-medium">¡Listo! Ya tenés tu tarjeta. Mostrá tu QR en el negocio para sumar sellos.</p>
        </div>
      )}

      <StampCard {...cardProps(view)} />
      {view.program.description && <p className="mt-4 text-stone-600">{view.program.description}</p>}

      <h2 className="mt-8 mb-3 font-display text-2xl">Premios</h2>
      <div className="space-y-2.5">
        {view.milestones.map((m) => {
          const won = view.rewards.find((r) => r.rewardId === m.id);
          const state = won?.status === "redeemed" ? "redeemed" : won ? "unlocked" : "locked";
          return (
            <div
              key={m.id}
              className={cn(
                "flex items-center gap-3 rounded-2xl p-4 ring-1",
                state === "unlocked" ? "bg-gold/10 ring-gold/40" : "bg-white ring-stone-200",
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  state === "unlocked" ? "bg-gold text-brand-900" : state === "redeemed" ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-400",
                )}
              >
                {state === "redeemed" ? <CheckCircle2 className="size-5" /> : state === "unlocked" ? <Gift className="size-5" /> : <Lock className="size-4" />}
              </span>
              <div className="flex-1">
                <p className="font-semibold">{m.title}</p>
                <p className="text-sm text-stone-500">Al llegar a {m.stampsRequired} sellos</p>
              </div>
              {state === "unlocked" && <Badge tone="warn">¡Para usar!</Badge>}
              {state === "redeemed" && <Badge tone="ok">Usado {fmtDate(won!.redeemedAt)}</Badge>}
            </div>
          );
        })}
      </div>
      {view.rewards.some((r) => r.status === "unlocked") && (
        <p className="mt-3 text-sm text-stone-500">Para usar un premio, mostrá tu QR en el negocio y pediles que lo marquen como entregado.</p>
      )}

      <h2 className="mt-8 mb-3 font-display text-2xl">Movimientos</h2>
      <Card className="divide-y divide-stone-100 p-0">
        {events.map((e) => (
          <div key={e.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="font-medium">{EVENT_TEXT[e.kind](e.quantity)}{e.kind === "redeem" && e.note ? `: ${e.note}` : ""}</span>
            <span className="text-stone-500">{fmtDateTime(e.createdAt)}</span>
          </div>
        ))}
        {events.length === 0 && <p className="px-4 py-6 text-center text-sm text-stone-500">Sin movimientos todavía.</p>}
      </Card>

      {history.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 font-display text-2xl">Tarjetas anteriores</h2>
          <div className="space-y-2">
            {history.map((h) => (
              <Link
                key={h.card.id}
                href={`/billetera/tarjeta/${h.card.id}`}
                className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-stone-200 hover:bg-stone-50"
              >
                <span className="font-medium">Tarjeta {h.card.cycle}</span>
                <span className="text-stone-500">
                  {h.card.status === "completed" ? `Completa el ${fmtDate(h.card.completedAt)}` : h.card.status === "expired" ? "Vencida" : "Activa"}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      <Card className="mt-8 space-y-2 text-sm text-stone-600">
        <p className="font-semibold text-stone-900">{view.business.name}</p>
        {view.business.address && (
          <p className="flex items-center gap-2">
            <MapPin className="size-4" /> {view.business.address}
          </p>
        )}
        {view.card.expiresAt && <p>Esta tarjeta vence el {fmtDate(view.card.expiresAt)}.</p>}
        {view.program.terms && <p className="whitespace-pre-line">{view.program.terms}</p>}
        <Link href={`/n/${view.business.slug}`} className="inline-block font-semibold text-brand-700 hover:underline">
          Ver el negocio →
        </Link>
      </Card>
    </div>
  );
}
