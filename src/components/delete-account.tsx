"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteAccountAction } from "@/app/billetera/actions";
import { ActionForm, Field, SubmitButton } from "./form";
import { buttonClass } from "./ui";

/** "Borrar mi cuenta", con un paso de confirmación que explica qué se pierde. */
export function DeleteAccount({ businessName }: { businessName?: string | null }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm text-stone-500 hover:bg-stone-100 hover:text-red-700"
      >
        <Trash2 className="size-4" /> Borrar mi cuenta
      </button>
    );
  return (
    <div className="rounded-2xl bg-red-50 p-5 text-sm text-red-900 ring-1 ring-red-200">
      <p className="font-display text-2xl">¿Borrar tu cuenta para siempre?</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>Se borran tus tarjetas, sellos y premios sin usar. No se pueden recuperar.</li>
        {businessName && (
          <li>
            También se borra tu negocio <b>{businessName}</b>, con sus tarjetas y clientes, y se cancela el débito automático.
          </li>
        )}
        <li>Tu QR deja de funcionar.</li>
      </ul>
      <ActionForm action={deleteAccountAction} className="mt-4">
        <Field label="Tu contraseña" name="deletePassword">
          <input id="deletePassword" name="deletePassword" type="password" autoComplete="current-password" className="input" />
        </Field>
        <Field label="Escribí BORRAR para confirmar" name="confirm">
          <input id="confirm" name="confirm" autoComplete="off" className="input uppercase" />
        </Field>
        <div className="flex flex-wrap gap-2">
          <SubmitButton variant="danger" pendingText="Borrando…">
            Sí, borrar mi cuenta
          </SubmitButton>
          <button type="button" onClick={() => setOpen(false)} className={buttonClass({ variant: "secondary" })}>
            No, volver
          </button>
        </div>
      </ActionForm>
    </div>
  );
}
