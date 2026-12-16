"use client";

import { useState } from "react";
import { SubmitButton } from "./form";
import { buttonClass } from "./ui";

/** Cancelar el débito automático, con un paso de confirmación que explica qué pasa. */
export function CancelSubscription({ action, until }: { action: () => Promise<void>; until: string }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={buttonClass({ variant: "ghost", size: "sm" }, "text-stone-500 hover:text-red-700")}>
        Cancelar suscripción
      </button>
    );
  return (
    <form action={action} className="rounded-xl bg-red-50 p-4 text-sm text-red-900 ring-1 ring-red-200">
      <p className="font-semibold">¿Cancelar el débito automático?</p>
      <p className="mt-1">
        No se te va a cobrar más. Podés seguir usando todo hasta el <b>{until}</b>; después, el panel se pausa hasta que vuelvas a activarlo.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <SubmitButton variant="danger" size="sm" pendingText="Cancelando…">
          Sí, cancelar
        </SubmitButton>
        <button type="button" onClick={() => setAsking(false)} className={buttonClass({ variant: "secondary", size: "sm" })}>
          No, seguir suscripto
        </button>
      </div>
    </form>
  );
}
