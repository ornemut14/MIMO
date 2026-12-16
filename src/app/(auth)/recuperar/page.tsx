import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { forgotAction } from "../actions";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-4xl">¿Olvidaste tu contraseña?</h1>
      <p className="mt-2 mb-8 text-stone-500">Te mandamos un enlace a tu email para crear una nueva.</p>
      <ActionForm action={forgotAction}>
        <Field label="Email" name="email">
          <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="input" required />
        </Field>
        <SubmitButton className="w-full" size="lg" pendingText="Enviando…">
          Enviar enlace
        </SubmitButton>
      </ActionForm>
      <p className="mt-8 text-center text-sm">
        <Link href="/ingresar" className="font-semibold text-brand-700 hover:underline">
          Volver a ingresar
        </Link>
      </p>
    </>
  );
}
