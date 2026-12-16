import type { Metadata } from "next";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { resetAction } from "../../actions";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function ResetPage({ params }: PageProps<"/restablecer/[token]">) {
  const { token } = await params;
  return (
    <>
      <h1 className="font-display text-4xl">Nueva contraseña</h1>
      <p className="mt-2 mb-8 text-stone-500">Elegí una contraseña nueva para tu cuenta.</p>
      <ActionForm action={resetAction}>
        <input type="hidden" name="token" value={token} />
        <Field label="Contraseña nueva" name="password" hint="Mínimo 8 caracteres.">
          <input id="password" name="password" type="password" autoComplete="new-password" className="input" required />
        </Field>
        <Field label="Repetila" name="confirm">
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" className="input" required />
        </Field>
        <SubmitButton className="w-full" size="lg" pendingText="Guardando…">
          Guardar e ingresar
        </SubmitButton>
      </ActionForm>
    </>
  );
}
