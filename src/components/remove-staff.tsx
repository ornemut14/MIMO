"use client";

import { useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { removeStaffAction } from "@/app/negocio/actions";

export function RemoveStaffButton({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => confirm("¿Quitar a esta persona del equipo?") && start(() => removeStaffAction(id))}
      className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
      aria-label="Quitar del equipo"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
    </button>
  );
}
