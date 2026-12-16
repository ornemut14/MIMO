import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { registerClientAction } from "../actions";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage({ searchParams }: PageProps<"/registro">) {
  const { next } = await searchParams;
  const nextStr = typeof next === "string" ? next : "";
  return (
    <>
      <h1 className="font-display text-4xl">Creá tu cuenta</h1>
      <p className="mt-2 mb-8 text-stone-500">Gratis. Juntá sellos y premios en todos los negocios adheridos con un solo QR.</p>
      <ActionForm action={registerClientAction}>
        <input type="hidden" name="next" value={nextStr} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <Field label="Nombre y apellido" name="name">
          <input id="name" name="name" autoComplete="name" className="input" required />
        </Field>
        <Field label="Email" name="email">
          <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="input" required />
        </Field>
        <Field label="Celular (opcional)" name="phone" hint="Así el negocio te encuentra si no tenés el QR a mano.">
          <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" className="input" />
        </Field>
        <Field label="Contraseña" name="password" hint="Mínimo 8 caracteres.">
          <input id="password" name="password" type="password" autoComplete="new-password" className="input" required />
        </Field>
        <SubmitButton className="mt-2 w-full" size="lg" pendingText="Creando tu cuenta…">
          Crear cuenta
        </SubmitButton>
        <p className="mt-4 text-center text-xs text-stone-500">
          Al crear tu cuenta aceptás los <Link href="/terminos" className="underline">términos</Link> y la{" "}
          <Link href="/privacidad" className="underline">política de privacidad</Link>.
        </p>
      </ActionForm>
      <p className="mt-8 text-center text-sm text-stone-600">
        ¿Ya tenés cuenta?{" "}
        <Link href={`/ingresar${nextStr ? `?next=${encodeURIComponent(nextStr)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          Ingresá
        </Link>
      </p>
    </>
  );
}
