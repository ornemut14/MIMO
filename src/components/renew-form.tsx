"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Crown, Lock } from "lucide-react";
import { SubmitButton } from "./form";
import { cn } from "@/lib/utils";

export type RenewPlan = {
  id: "basic" | "featured";
  name: string;
  tagline: string;
  features: readonly string[];
  price: string;
  /** Sin lugar en Destacados: no se puede pagar, solo anotarse en la lista. */
  full?: boolean;
  note?: string;
};

/** Renovar: se ven los dos planes, se elige uno y recién al tocar "Pagar" se cobra. */
export function RenewForm({
  plans,
  initial,
  action,
  disabled,
  title,
}: {
  plans: RenewPlan[];
  initial: "basic" | "featured";
  action: (data: FormData) => Promise<void>;
  disabled?: boolean;
  title: string;
}) {
  const start = plans.find((p) => p.id === initial && !p.full) ? initial : "basic";
  const [plan, setPlan] = useState<"basic" | "featured">(start);
  const chosen = plans.find((p) => p.id === plan)!;

  return (
    <form action={action}>
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-1 text-sm text-stone-500">Elegí el plan para el próximo mes. No se cobra nada hasta que toques «Pagar».</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Plan">
        {plans.map((p) => {
          const featured = p.id === "featured";
          const selected = plan === p.id;
          return (
            <label
              key={p.id}
              className={cn(
                "relative flex cursor-pointer flex-col rounded-3xl p-6 ring-1 transition",
                featured ? "grain overflow-hidden bg-gradient-to-br from-brand-800 to-brand-900 text-cream ring-brand-900" : "bg-white ring-stone-200",
                selected && (featured ? "ring-4 ring-gold" : "ring-2 ring-brand-500"),
                p.full && "cursor-not-allowed opacity-70",
              )}
            >
              <input
                type="radio"
                name="plan"
                value={p.id}
                checked={selected}
                disabled={p.full || disabled}
                onChange={() => setPlan(p.id)}
                className="sr-only"
              />
              <div className="flex items-center justify-between">
                <p className={cn("flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.15em]", featured ? "text-gold" : "text-brand-700")}>
                  {featured && <Crown className="size-4" />} {p.name}
                </p>
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full ring-2",
                    selected ? (featured ? "bg-gold ring-gold" : "bg-brand-600 ring-brand-600") : featured ? "ring-cream/40" : "ring-stone-300",
                  )}
                >
                  {selected && <span className={cn("size-2.5 rounded-full", featured ? "bg-brand-900" : "bg-white")} />}
                </span>
              </div>
              <p className="mt-3 font-display text-5xl">
                {p.price}
                <span className={cn("font-sans text-base", featured ? "text-cream/60" : "text-stone-500")}> / mes</span>
              </p>
              <p className={cn("mt-1 text-sm", featured ? "text-cream/70" : "text-stone-500")}>{p.tagline}</p>
              {p.note && (
                <p className={cn("mt-3 w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider", p.full ? "bg-red-400/20 text-red-100" : "bg-gold/20 text-gold")}>
                  {p.full && <Lock className="mr-1 inline size-3" />}
                  {p.note}
                </p>
              )}
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", featured ? "text-gold" : "text-brand-600")} /> {f}
                  </li>
                ))}
              </ul>
            </label>
          );
        })}
      </div>
      <SubmitButton size="lg" className="mt-6 w-full" disabled={disabled} pendingText="Abriendo Mercado Pago…">
        <CreditCard className="size-5" /> Pagar {chosen.price} · plan {chosen.name}
      </SubmitButton>
      <p className="mt-2 text-center text-xs text-stone-500">Pagás una sola vez por este mes con Mercado Pago. No queda ningún cobro automático.</p>
    </form>
  );
}
