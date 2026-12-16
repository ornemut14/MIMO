import Link from "next/link";
import type { Metadata } from "next";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { loginAction } from "../actions";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage({ searchParams }: PageProps<"/ingresar">) {
  const { next } = await searchParams;
  const nextStr = typeof next === "string" ? next : "";
  return (
    <>
      <h1 className="font-display text-4xl">Hola de nuevo</h1>
      <p className="mt-2 mb-8 text-stone-500">Ingresá para ver tus tarjetas o el panel de tu negocio.</p>
      <ActionForm action={loginAction}>
        <input type="hidden" name="next" value={nextStr} />
        <Field label="Email" name="email">
          <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="input" required />
        </Field>
        <Field label="Contraseña" name="password">
          <input id="password" name="password" type="password" autoComplete="current-password" className="input" required />
        </Field>
        <div className="-mt-2 mb-6 text-right text-sm">
          <Link href="/recuperar" className="text-brand-700 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <SubmitButton className="w-full" size="lg" pendingText="Ingresando…">
          Ingresar
        </SubmitButton>
      </ActionForm>
      <div className="mt-8 space-y-2 text-center text-sm text-stone-600">
        <p>
          ¿No tenés cuenta?{" "}
          <Link href={`/registro${nextStr ? `?next=${encodeURIComponent(nextStr)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
            Creá tu cuenta gratis
          </Link>
        </p>
        <p>
          ¿Tenés un negocio?{" "}
          <Link href="/registro/negocio" className="font-semibold text-brand-700 hover:underline">
            Registralo acá
          </Link>
        </p>
      </div>
    </>
  );
}
