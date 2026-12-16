"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { setProgramStatusAction } from "@/app/negocio/actions";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "active", label: "Activa" },
  { value: "paused", label: "Pausada" },
  { value: "ended", label: "Finalizada" },
] as const;

/** Activa / pausada / finalizada. Pausar no borra nada: los premios ganados se respetan. */
export function ProgramStatusControls({ id, status }: { id: number; status: "active" | "paused" | "ended" }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      {pending && <Loader2 className="size-4 animate-spin text-stone-400" />}
      <div className="inline-flex rounded-xl bg-stone-100 p-1">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            disabled={pending}
            onClick={() => {
              if (o.value === status) return;
              if (o.value === "ended" && !confirm("¿Finalizar esta tarjeta? No se podrán cargar más sellos. Los premios ya ganados se mantienen.")) return;
              start(() => setProgramStatusAction(id, o.value));
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition",
              status === o.value ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-900",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
