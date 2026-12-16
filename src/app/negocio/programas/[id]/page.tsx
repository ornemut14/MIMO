import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, PartyPopper } from "lucide-react";
import { db } from "@/db";
import { programRewards, programs } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { logoUrl } from "@/lib/views";
import { ProgramEditor } from "@/components/program-editor";
import { ProgramStatusControls } from "@/components/program-status";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Editar tarjeta" };

export default async function EditProgramPage({ params, searchParams }: PageProps<"/negocio/programas/[id]">) {
  const { business, access } = await requireBusiness();
  const id = Number((await params).id);
  const { creada } = await searchParams;
  const p = await db.query.programs.findFirst({
    where: and(eq(programs.id, id), eq(programs.businessId, business.id)),
    with: { rewards: { where: eq(programRewards.archived, false), orderBy: asc(programRewards.stampsRequired) } },
  });
  if (!p) notFound();

  return (
    <div>
      <Link href="/negocio/programas" className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" /> Tarjetas
      </Link>
      {creada && (
        <div className="animate-pop mb-6 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800 ring-1 ring-emerald-200">
          <PartyPopper className="size-5" />
          <p className="text-sm font-medium">
            ¡Tu tarjeta está lista! Escaneá el QR de un cliente para cargarle sellos o compartí tu{" "}
            <Link href="/negocio/ajustes#compartir" className="underline">
              link
            </Link>
            .
          </p>
        </div>
      )}
      <PageHeader title={p.name} action={access.active ? <ProgramStatusControls id={p.id} status={p.status} /> : undefined} />
      <ProgramEditor
        businessName={business.name}
        logoUrl={logoUrl(business.logoPath)}
        initial={{
          id: p.id,
          name: p.name,
          description: p.description ?? "",
          totalStamps: p.totalStamps,
          stampIcon: p.stampIcon,
          bgColor: p.bgColor,
          fgColor: p.fgColor,
          accentColor: p.accentColor,
          terms: p.terms ?? "",
          cardValidityDays: p.cardValidityDays,
          isPublic: p.isPublic,
          rewards: p.rewards.map((r) => ({
            id: r.id,
            stampsRequired: r.stampsRequired,
            type: r.type,
            title: r.title,
            value: r.value === null ? null : Number(r.value),
          })),
        }}
      />
    </div>
  );
}
