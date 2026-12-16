import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { logoUrl } from "@/lib/views";
import { ProgramEditor } from "@/components/program-editor";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Nueva tarjeta" };

export default async function NewProgramPage() {
  const { business } = await requireBusiness({ needsActive: true });
  return (
    <div>
      <Link href="/negocio/programas" className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-4" /> Tarjetas
      </Link>
      <PageHeader title="Nueva tarjeta" subtitle="Armala a tu gusto y mirá cómo queda a la derecha." />
      <ProgramEditor businessName={business.name} logoUrl={logoUrl(business.logoPath)} />
    </div>
  );
}
