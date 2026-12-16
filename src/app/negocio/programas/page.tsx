import Link from "next/link";
import type { Metadata } from "next";
import { and, asc, count, eq } from "drizzle-orm";
import { CreditCard, Plus } from "lucide-react";
import { db } from "@/db";
import { cards, programRewards, programs } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { logoUrl } from "@/lib/views";
import { StampCard } from "@/components/stamp-card";
import { Badge, ButtonLink, Empty, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Tarjetas" };

const STATUS = { active: ["Activa", "ok"], paused: ["Pausada", "warn"], ended: ["Finalizada", "muted"] } as const;

export default async function ProgramsPage() {
  const { business } = await requireBusiness();
  const list = await db.query.programs.findMany({
    where: eq(programs.businessId, business.id),
    with: { rewards: { where: eq(programRewards.archived, false), orderBy: asc(programRewards.stampsRequired) } },
    orderBy: asc(programs.createdAt),
  });
  const counts = await db
    .select({ programId: cards.programId, n: count() })
    .from(cards)
    .where(and(eq(cards.businessId, business.id), eq(cards.status, "active")))
    .groupBy(cards.programId);

  return (
    <div>
      <PageHeader
        title="Tus tarjetas"
        subtitle="Cada tarjeta tiene sus sellos, premios y diseño."
        action={
          <ButtonLink href="/negocio/programas/nueva">
            <Plus className="size-4" /> Nueva tarjeta
          </ButtonLink>
        }
      />
      {list.length === 0 ? (
        <Empty icon={<CreditCard className="size-8" />} title="Creá tu primera tarjeta de sellos">
          <p>Definí cuántos sellos tiene, qué premios da y con qué colores. Lleva un minuto.</p>
          <ButtonLink href="/negocio/programas/nueva" className="mt-5">
            Crear tarjeta
          </ButtonLink>
        </Empty>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {list.map((p) => {
            const [label, tone] = STATUS[p.status];
            const n = counts.find((c) => c.programId === p.id)?.n ?? 0;
            return (
              <Link key={p.id} href={`/negocio/programas/${p.id}`} className="group block">
                <StampCard
                  programName={p.name}
                  businessName={business.name}
                  logoUrl={logoUrl(business.logoPath)}
                  bgColor={p.bgColor}
                  fgColor={p.fgColor}
                  accentColor={p.accentColor}
                  icon={p.stampIcon}
                  total={p.totalStamps}
                  stamps={Math.ceil(p.totalStamps / 2)}
                  milestones={p.rewards}
                  className="transition group-hover:-translate-y-0.5"
                  compact
                />
                <div className="mt-3 flex items-center justify-between px-1 text-sm">
                  <span className="text-stone-600">
                    {n} {n === 1 ? "cliente con tarjeta activa" : "clientes con tarjeta activa"}
                  </span>
                  <Badge tone={tone}>{label}</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
