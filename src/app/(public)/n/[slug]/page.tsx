import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";
import { AtSign, Gift, MapPin, Phone } from "lucide-react";
import { db } from "@/db";
import { businesses, cards, categories, programRewards, programs, subscriptions } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { subscriptionAccess } from "@/lib/subscription";
import { logoUrl } from "@/lib/views";
import { provinceName } from "@/lib/provinces";
import { placeLabel } from "@/components/business-tile";
import { StampCard } from "@/components/stamp-card";
import { ButtonLink, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { joinProgramAction } from "@/app/billetera/actions";

async function load(slug: string) {
  const [row] = await db
    .select({ b: businesses, category: categories.name, sub: subscriptions })
    .from(businesses)
    .leftJoin(categories, eq(categories.id, businesses.categoryId))
    .leftJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
    .where(eq(businesses.slug, slug))
    .limit(1);
  return row;
}

export async function generateMetadata({ params }: PageProps<"/n/[slug]">): Promise<Metadata> {
  const row = await load((await params).slug);
  if (!row) return { title: "Negocio no encontrado" };
  return { title: row.b.name, description: row.b.description ?? `Sumate a la tarjeta de beneficios de ${row.b.name}.` };
}

export default async function BusinessPublicPage({ params, searchParams }: PageProps<"/n/[slug]">) {
  const { slug } = await params;
  const { error } = await searchParams;
  const row = await load(slug);
  if (!row) notFound();
  const { b, category } = row;
  const active = subscriptionAccess(row.sub).active;

  const [list, user] = await Promise.all([
    db.query.programs.findMany({
      where: and(eq(programs.businessId, b.id), eq(programs.status, "active"), eq(programs.isPublic, true)),
      with: { rewards: { where: eq(programRewards.archived, false), orderBy: asc(programRewards.stampsRequired) } },
      orderBy: asc(programs.createdAt),
    }),
    getUser(),
  ]);
  const mine = user
    ? await db.select({ programId: cards.programId, id: cards.id }).from(cards).where(and(eq(cards.userId, user.id), eq(cards.businessId, b.id), eq(cards.status, "active")))
    : [];
  const logo = logoUrl(b.logoPath);

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex flex-col items-center text-center">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="size-24 rounded-3xl object-cover shadow-lg ring-1 ring-stone-200" />
        ) : (
          <span className="flex size-24 items-center justify-center rounded-3xl font-display text-5xl text-white shadow-lg" style={{ background: b.primaryColor }}>
            {b.name.slice(0, 1)}
          </span>
        )}
        <h1 className="mt-5 font-display text-5xl">{b.name}</h1>
        {category && (
          <p className="mt-1 text-stone-500">
            {category}
            {placeLabel(b) && <> · {placeLabel(b)}</>}
          </p>
        )}
        {b.description && <p className="mt-4 max-w-xl text-stone-600">{b.description}</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-stone-600">
          {b.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.address, b.city, provinceName(b.province)].filter(Boolean).join(", "))}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-stone-900">
              <MapPin className="size-4" /> {b.address}
            </a>
          )}
          {b.phone && (
            <a href={`https://wa.me/${b.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-stone-900">
              <Phone className="size-4" /> {b.phone}
            </a>
          )}
          {b.instagram && (
            <a href={`https://instagram.com/${b.instagram}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-stone-900">
              <AtSign className="size-4" /> {b.instagram}
            </a>
          )}
        </div>
      </div>

      {typeof error === "string" && (
        <div className="mt-8">
          <Notice tone="bad">{error}</Notice>
        </div>
      )}

      <div className="mt-12 space-y-12">
        {(!active || list.length === 0) && (
          <p className="text-center text-stone-500">Este negocio todavía no tiene tarjetas disponibles.</p>
        )}
        {active &&
          list.map((p) => {
            const has = mine.find((m) => m.programId === p.id);
            return (
              <section key={p.id} className="mx-auto max-w-md">
                <StampCard
                  programName={p.name}
                  businessName={b.name}
                  logoUrl={logo}
                  bgColor={p.bgColor}
                  fgColor={p.fgColor}
                  accentColor={p.accentColor}
                  icon={p.stampIcon}
                  total={p.totalStamps}
                  stamps={0}
                  milestones={p.rewards}
                />
                {p.description && <p className="mt-4 text-center text-stone-600">{p.description}</p>}
                <ul className="mt-5 space-y-2">
                  {p.rewards.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-stone-200">
                      <Gift className="size-5 text-brand-600" />
                      <span className="flex-1 font-medium">{r.title}</span>
                      <span className="text-sm text-stone-500">{r.stampsRequired === 1 ? "1 sello" : `${r.stampsRequired} sellos`}</span>
                    </li>
                  ))}
                </ul>
                {p.terms && <p className="mt-3 whitespace-pre-line text-xs text-stone-500">{p.terms}</p>}
                <div className="mt-6">
                  {has ? (
                    <ButtonLink href={`/billetera/tarjeta/${has.id}`} variant="secondary" size="lg" className="w-full">
                      Ya la tenés · Ver mi tarjeta
                    </ButtonLink>
                  ) : (
                    <form action={joinProgramAction}>
                      <input type="hidden" name="programId" value={p.id} />
                      <input type="hidden" name="slug" value={b.slug} />
                      <SubmitButton size="lg" className="w-full" pendingText="Sumándote…">
                        {user ? "Obtener mi tarjeta" : "Crear cuenta y obtener mi tarjeta"}
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </section>
            );
          })}
      </div>
    </div>
  );
}
