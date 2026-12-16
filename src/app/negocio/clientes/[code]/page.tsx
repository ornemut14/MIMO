import Link from "next/link";
import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, Gift, ScanLine, UserX } from "lucide-react";
import { db } from "@/db";
import { businessCustomers, programRewards, programs, users } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { getCardsForUser } from "@/lib/loyalty";
import { logoUrl } from "@/lib/views";
import { fmtDate, normalizeQrCode } from "@/lib/utils";
import { RedeemButton, StampManager } from "@/components/stamp-manager";
import { ButtonLink, Card, Empty } from "@/components/ui";

export const metadata: Metadata = { title: "Cliente" };

export default async function ClientPage({ params }: PageProps<"/negocio/clientes/[code]">) {
  const { business, access } = await requireBusiness();
  const code = normalizeQrCode((await params).code);
  const [client] = await db
    .select({ id: users.id, name: users.name, qrCode: users.qrCode })
    .from(users)
    .where(eq(users.qrCode, code))
    .limit(1);

  if (!client)
    return (
      <div className="mx-auto max-w-md">
        <Empty icon={<UserX className="size-8" />} title="No encontramos ese QR">
          <p>Puede que no sea un QR de la app. Pedile al cliente que abra “Mi QR”.</p>
          <ButtonLink href="/negocio/escanear" className="mt-5">
            Escanear de nuevo
          </ButtonLink>
        </Empty>
      </div>
    );

  const [rel, progs, cards] = await Promise.all([
    db.select().from(businessCustomers).where(and(eq(businessCustomers.businessId, business.id), eq(businessCustomers.userId, client.id))).limit(1),
    db.query.programs.findMany({
      where: and(eq(programs.businessId, business.id), eq(programs.status, "active")),
      with: { rewards: { where: eq(programRewards.archived, false), orderBy: asc(programRewards.stampsRequired) } },
      orderBy: asc(programs.createdAt),
    }),
    getCardsForUser(client.id, { businessId: business.id }),
  ]);
  const since = rel[0]?.joinedAt;
  const pendingRewards = cards.flatMap((c) => c.rewards.filter((r) => r.status === "unlocked").map((r) => ({ ...r, programName: c.program.name })));

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/negocio/escanear" className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" /> Escanear otro
      </Link>

      <div className="flex items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand-100 font-display text-2xl text-brand-700">
          {client.name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <h1 className="font-display text-3xl leading-tight">{client.name}</h1>
          <p className="text-sm text-stone-500">{since ? `Cliente desde ${fmtDate(since)}` : "Cliente nuevo"}</p>
        </div>
      </div>

      {pendingRewards.length > 0 && (
        <Card className="mt-6 border-gold/50 bg-gold/5">
          <h2 className="flex items-center gap-2 font-semibold">
            <Gift className="size-5 text-[#b07f22]" /> Premios para entregar
          </h2>
          <ul className="mt-3 divide-y divide-gold/20">
            {pendingRewards.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <b className="block">{r.title}</b>
                  <span className="text-sm text-stone-500">
                    {r.programName} · ganado el {fmtDate(r.unlockedAt)}
                  </span>
                </span>
                {access.active && <RedeemButton id={r.id} title={r.title} />}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {!access.active && (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          Tu suscripción no está activa: no se pueden cargar sellos. <Link href="/negocio/suscripcion" className="font-semibold underline">Activarla</Link>
        </p>
      )}

      <div className="mt-6 space-y-10">
        {progs.length === 0 && (
          <Empty icon={<ScanLine className="size-8" />} title="Todavía no creaste una tarjeta">
            <ButtonLink href="/negocio/programas/nueva" className="mt-4">
              Crear mi tarjeta
            </ButtonLink>
          </Empty>
        )}
        {progs.map((p) => {
          const c = cards.find((x) => x.program.id === p.id && x.card.status === "active");
          return (
            <section key={p.id}>
              {progs.length > 1 && <h2 className="mb-3 font-display text-2xl">{p.name}</h2>}
              <StampManager
                code={client.qrCode}
                programId={p.id}
                disabled={!access.active}
                card={{
                  programName: p.name,
                  businessName: business.name,
                  logoUrl: logoUrl(business.logoPath),
                  bgColor: p.bgColor,
                  fgColor: p.fgColor,
                  accentColor: p.accentColor,
                  icon: p.stampIcon,
                  total: c?.card.totalStamps ?? p.totalStamps,
                  stamps: c?.card.stamps ?? 0,
                  milestones: p.rewards.map((r) => ({ stampsRequired: r.stampsRequired, title: r.title })),
                  tag: c && c.card.cycle > 1 ? `Tarjeta ${c.card.cycle}` : !c ? "Nueva" : undefined,
                }}
              />
            </section>
          );
        })}
      </div>
    </div>
  );
}
