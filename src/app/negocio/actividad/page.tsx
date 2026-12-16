import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/mysql-core";
import { Gift } from "lucide-react";
import { db } from "@/db";
import { cardEvents, cardRewards, users } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { cn, fmtDate, fmtDateTime } from "@/lib/utils";
import { RedeemButton } from "@/components/stamp-manager";
import { Empty, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Actividad" };

const actor = alias(users, "actor");

const TEXT: Record<string, (q: number, note: string | null) => string> = {
  stamps: (q) => (q === 1 ? "sumó 1 sello" : `sumó ${q} sellos`),
  adjust: (q) => `ajuste de ${q} sellos`,
  redeem: (_, n) => `recibió el premio “${n}”`,
  completed: () => "completó la tarjeta",
  renewed: () => "empezó una tarjeta nueva",
  joined: () => "se sumó al programa",
};

export default async function ActivityPage({ searchParams }: PageProps<"/negocio/actividad">) {
  const { business, access } = await requireBusiness();
  const { ver } = await searchParams;
  const tab = ver === "premios" ? "premios" : "movimientos";

  return (
    <div>
      <PageHeader title="Actividad" subtitle="Todo queda registrado: quién cargó cada sello y cuándo." />
      <div className="mb-5 inline-flex rounded-xl bg-stone-100 p-1">
        {[
          ["movimientos", "Movimientos"],
          ["premios", "Premios por entregar"],
        ].map(([key, label]) => (
          <Link
            key={key}
            href={key === "premios" ? "/negocio/actividad?ver=premios" : "/negocio/actividad"}
            className={cn("rounded-lg px-3.5 py-1.5 text-sm font-medium", tab === key ? "bg-white shadow-sm" : "text-stone-500")}
          >
            {label}
          </Link>
        ))}
      </div>
      {tab === "premios" ? <PendingRewards businessId={business.id} canRedeem={access.active} /> : <Events businessId={business.id} />}
    </div>
  );
}

async function Events({ businessId }: { businessId: number }) {
  const rows = await db
    .select({ e: cardEvents, client: users.name, qrCode: users.qrCode, actorName: actor.name })
    .from(cardEvents)
    .innerJoin(users, eq(users.id, cardEvents.userId))
    .leftJoin(actor, eq(actor.id, cardEvents.actorId))
    .where(eq(cardEvents.businessId, businessId))
    .orderBy(desc(cardEvents.createdAt), desc(cardEvents.id))
    .limit(200);
  if (!rows.length) return <Empty title="Sin movimientos todavía" />;
  return (
    <div className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
      {rows.map(({ e, client, qrCode, actorName }) => (
        <Link key={e.id} href={`/negocio/clientes/${qrCode}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-stone-50">
          <span className="flex-1">
            <b>{client}</b> {TEXT[e.kind](e.quantity, e.note)}
            {e.kind !== "joined" && e.kind !== "renewed" && e.kind !== "completed" && actorName && (
              <span className="block text-xs text-stone-400">por {actorName}</span>
            )}
          </span>
          <span className="text-xs text-stone-500">{fmtDateTime(e.createdAt)}</span>
        </Link>
      ))}
    </div>
  );
}

async function PendingRewards({ businessId, canRedeem }: { businessId: number; canRedeem: boolean }) {
  const rows = await db
    .select({ r: cardRewards, client: users.name, qrCode: users.qrCode })
    .from(cardRewards)
    .innerJoin(users, eq(users.id, cardRewards.userId))
    .where(and(eq(cardRewards.businessId, businessId), eq(cardRewards.status, "unlocked")))
    .orderBy(desc(cardRewards.unlockedAt))
    .limit(200);
  if (!rows.length) return <Empty icon={<Gift className="size-8" />} title="No hay premios pendientes de entrega" />;
  return (
    <div className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
      {rows.map(({ r, client, qrCode }) => (
        <div key={r.id} className="flex items-center gap-3 px-4 py-3">
          <Link href={`/negocio/clientes/${qrCode}`} className="flex-1 text-sm">
            <b className="block">{client}</b>
            <span className="text-stone-500">
              {r.title} · ganado el {fmtDate(r.unlockedAt)}
            </span>
          </Link>
          {canRedeem && <RedeemButton id={r.id} title={r.title} />}
        </div>
      ))}
    </div>
  );
}
