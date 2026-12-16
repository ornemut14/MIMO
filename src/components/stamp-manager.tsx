"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Gift, Loader2, Minus, Plus } from "lucide-react";
import { StampCard, type StampCardProps } from "./stamp-card";
import { addStampsAction, redeemRewardAction } from "@/app/negocio/actions";
import { cn } from "@/lib/utils";

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/**
 * Tocar cuántos sellos sumar → ver cómo queda la tarjeta → "Guardar sellos".
 * La billetera del cliente se actualiza sola al guardar.
 */
export function StampManager({
  code,
  programId,
  card,
  disabled,
}: {
  code: string;
  programId: number;
  card: StampCardProps;
  disabled?: boolean;
}) {
  const [qty, setQty] = useState(1);
  const [requestId, setRequestId] = useState(newId);
  const [pending, start] = useTransition();
  const [done, setDone] = useState<{ added: number; unlocked: string[]; completed: number } | null>(null);
  const [error, setError] = useState("");

  const total = card.total;
  const after = card.stamps + qty;
  const preview = Math.min(after, total);
  const overflow = after - total;

  function save() {
    setError("");
    start(async () => {
      const res = await addStampsAction({ code, programId, quantity: qty, requestId });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigator.vibrate?.(60);
      setDone({ added: qty, unlocked: res.data.unlocked, completed: res.data.completedCycles });
      setQty(1);
      setRequestId(newId());
    });
  }

  return (
    <div className="space-y-4">
      <StampCard {...card} adding={done ? 0 : preview - card.stamps} />

      {done ? (
        <div className="animate-pop rounded-2xl bg-emerald-50 p-5 text-center ring-1 ring-emerald-200">
          <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
          <p className="mt-2 text-lg font-semibold text-emerald-900">
            {done.added === 1 ? "+1 sello guardado" : `+${done.added} sellos guardados`}
          </p>
          {done.completed > 0 && <p className="mt-1 text-sm text-emerald-800">¡Completó la tarjeta! Ya empezó una nueva.</p>}
          {done.unlocked.length > 0 && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-[#8a6420]">
              <Gift className="size-4" /> Ganó: {done.unlocked.join(", ")}
            </p>
          )}
          <button onClick={() => setDone(null)} className="mt-4 block w-full text-sm font-semibold text-emerald-800 underline">
            Sumar más sellos
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
          <p className="text-center text-sm font-medium text-stone-500">¿Cuántos sellos sumás?</p>
          <div className="mt-3 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1 || pending}
              className="flex size-14 items-center justify-center rounded-2xl bg-stone-100 text-stone-700 active:scale-95 disabled:opacity-40"
              aria-label="Uno menos"
            >
              <Minus className="size-6" />
            </button>
            <span className="w-16 text-center font-display text-6xl tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(100, q + 1))}
              disabled={pending}
              className="flex size-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 active:scale-95"
              aria-label="Uno más"
            >
              <Plus className="size-6" />
            </button>
          </div>
          <div className="mt-3 flex justify-center gap-2">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQty(n)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold ring-1",
                  qty === n ? "bg-ink text-white ring-ink" : "bg-white text-stone-600 ring-stone-200",
                )}
              >
                {n === 1 ? "Vino sola/o" : n === 2 ? "Vino acompañada/o" : "3 sellos"}
              </button>
            ))}
          </div>
          <p className="mt-3 text-center text-sm text-stone-500">
            Queda en <b className="text-stone-900">{preview} / {total}</b>
            {overflow > 0 && <> · completa la tarjeta y empieza otra con {overflow}</>}
          </p>
          {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-700">{error}</p>}
          <button
            type="button"
            onClick={save}
            disabled={pending || disabled}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 text-lg font-semibold text-white shadow-lg shadow-brand-700/25 active:scale-[.99] disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-5 animate-spin" /> : null}
            {pending ? "Guardando…" : `Guardar ${qty === 1 ? "sello" : `${qty} sellos`}`}
          </button>
        </div>
      )}
    </div>
  );
}

/** Botón para marcar un premio como entregado. */
export function RedeemButton({ id, title }: { id: number; title: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<"idle" | "confirm" | "done">("idle");
  const [error, setError] = useState("");
  if (state === "done")
    return (
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="size-4" /> Entregado
      </span>
    );
  if (state === "confirm")
    return (
      <span className="flex flex-col items-end gap-1">
        <span className="flex gap-2">
          <button onClick={() => setState("idle")} className="rounded-lg px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100">
            No
          </button>
          <button
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await redeemRewardAction(id);
                if (r.ok) setState("done");
                else setError(r.error);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white"
          >
            {pending && <Loader2 className="size-3.5 animate-spin" />} Sí, entregar
          </button>
        </span>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </span>
    );
  return (
    <button
      onClick={() => setState("confirm")}
      title={`Entregar: ${title}`}
      className="rounded-xl bg-ink px-3.5 py-2 text-sm font-semibold text-white active:scale-95"
    >
      Entregar
    </button>
  );
}
