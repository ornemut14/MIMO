import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2, Gift } from "lucide-react";
import { db } from "@/db";
import { businesses, cardRewards } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/utils";
import { Badge, Empty } from "@/components/ui";

export const metadata: Metadata = { title: "Mis premios" };

export default async function RewardsPage() {
  const user = await requireUser();
  const rows = await db
    .select({ reward: cardRewards, business: { name: businesses.name } })
    .from(cardRewards)
    .innerJoin(businesses, eq(businesses.id, cardRewards.businessId))
    .where(eq(cardRewards.userId, user.id))
    .orderBy(desc(cardRewards.unlockedAt))
    .limit(200);
  const available = rows.filter((r) => r.reward.status === "unlocked");
  const used = rows.filter((r) => r.reward.status === "redeemed");

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-4xl">Mis premios</h1>
      <p className="mt-1 text-stone-500">Mostrá tu QR en el negocio para usarlos.</p>

      <h2 className="mt-8 mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">Para usar</h2>
      {available.length === 0 ? (
        <Empty icon={<Gift className="size-8" />} title="No tenés premios pendientes">
          Seguí sumando sellos: cuando llegues a un premio, aparece acá.
        </Empty>
      ) : (
        <div className="space-y-2.5">
          {available.map(({ reward, business }) => (
            <Link
              key={reward.id}
              href={`/billetera/tarjeta/${reward.cardId}`}
              className="flex items-center gap-3 rounded-2xl bg-gold/10 p-4 ring-1 ring-gold/40"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-gold text-brand-900">
                <Gift className="size-5" />
              </span>
              <span className="flex-1">
                <b className="block">{reward.title}</b>
                <span className="text-sm text-stone-600">{business.name} · ganado el {fmtDate(reward.unlockedAt)}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {used.length > 0 && (
        <>
          <h2 className="mt-10 mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">Ya usados</h2>
          <div className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
            {used.map(({ reward, business }) => (
              <div key={reward.id} className="flex items-center gap-3 px-4 py-3">
                <CheckCircle2 className="size-5 text-emerald-600" />
                <span className="flex-1 text-sm">
                  <b>{reward.title}</b> · {business.name}
                </span>
                <Badge tone="ok">{fmtDate(reward.redeemedAt)}</Badge>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
