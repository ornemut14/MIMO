import type { Metadata } from "next";
import { HeartHandshake } from "lucide-react";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Cuenta borrada", robots: { index: false } };

export default function AccountDeleted() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <HeartHandshake className="mx-auto size-10 text-brand-600" strokeWidth={1.4} />
      <h1 className="mt-6 font-display text-4xl">Tu cuenta fue borrada</h1>
      <p className="mt-3 text-stone-600">Borramos tus datos, tarjetas y sellos. Gracias por haber sido parte. Si algún día querés volver, te esperamos.</p>
      <ButtonLink href="/" variant="secondary" className="mt-8">
        Ir al inicio
      </ButtonLink>
    </div>
  );
}
