import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getMembership, getUser } from "@/lib/auth";
import { normalizeQrCode } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "QR de cliente", robots: { index: false } };

/**
 * Lo que abre el QR de un cliente. Si lo escanea alguien de un negocio (incluso
 * con la cámara común del celular), va directo a la ficha para cargar sellos.
 */
export default async function ClientQrLanding({ params }: PageProps<"/c/[code]">) {
  const code = normalizeQrCode((await params).code);
  const user = await getUser();
  if (user && (await getMembership(user.id))) redirect(`/negocio/clientes/${code}`);

  const own = user?.qrCode === code;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Brand />
      <h1 className="mt-8 font-display text-4xl">{own ? "Este es tu QR" : "QR de cliente"}</h1>
      <p className="mt-3 max-w-sm text-stone-600">
        {own
          ? "Mostralo en el negocio para que te carguen los sellos."
          : "Este código identifica a un cliente. Los negocios adheridos lo escanean desde su panel para cargar sellos."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {user ? (
          <ButtonLink href="/inicio">Ir a mi cuenta</ButtonLink>
        ) : (
          <>
            <ButtonLink href={`/ingresar?next=${encodeURIComponent(`/c/${code}`)}`}>Soy un negocio: ingresar</ButtonLink>
            <ButtonLink href="/registro" variant="secondary">
              Crear mi cuenta
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}
