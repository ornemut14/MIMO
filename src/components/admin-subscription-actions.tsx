"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { extendTrialAction, manualPaymentAction, setPlanAction, setSubscriptionStatusAction } from "@/app/admin/actions";
import { buttonClass } from "./ui";

export function AdminSubscriptionActions({ businessId, suspended, plan }: { businessId: number; suspended: boolean; plan: "basic" | "featured" }) {
  const [pending, start] = useTransition();
  const run = (msg: string, fn: () => Promise<void>) => {
    if (confirm(msg)) start(fn);
  };
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
      <button
        disabled={pending}
        onClick={() => run("¿Registrar un pago manual de 1 mes? Renueva el plan que tiene (o el que ya eligió).", () => manualPaymentAction(businessId, 1))}
        className={buttonClass({ size: "sm" })}
      >
        Registrar pago (1 mes)
      </button>
      <button
        disabled={pending}
        onClick={() => run("¿Extender la prueba gratis 7 días?", () => extendTrialAction(businessId, 7))}
        className={buttonClass({ variant: "secondary", size: "sm" })}
      >
        +7 días de prueba
      </button>
      <button
        disabled={pending}
        onClick={() =>
          plan === "featured"
            ? run("¿Pasar al plan Común? Deja de aparecer en Destacados.", () => setPlanAction(businessId, "basic"))
            : run("¿Pasar al plan Destacado? Si hay cupo (máximo 5), aparece arriba en Explorar; si no, entra en la lista de prioridad.", () => setPlanAction(businessId, "featured"))
        }
        className={buttonClass({ variant: "secondary", size: "sm" })}
      >
        {plan === "featured" ? "Pasar a Común" : "Pasar a Destacado"}
      </button>
      {suspended ? (
        <button
          disabled={pending}
          onClick={() => run("¿Reactivar el negocio?", () => setSubscriptionStatusAction(businessId, "active"))}
          className={buttonClass({ variant: "secondary", size: "sm" })}
        >
          Reactivar
        </button>
      ) : (
        <button
          disabled={pending}
          onClick={() => run("¿Suspender el negocio? No podrá cargar sellos hasta que lo reactives.", () => setSubscriptionStatusAction(businessId, "suspended"))}
          className={buttonClass({ variant: "ghost", size: "sm" }, "text-red-600 hover:bg-red-50")}
        >
          Suspender
        </button>
      )}
      {pending && <Loader2 className="size-4 animate-spin text-stone-400" />}
    </div>
  );
}
