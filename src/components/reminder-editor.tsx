"use client";

import { useState, useTransition } from "react";
import { BellRing, Check, Send } from "lucide-react";
import { saveReminderAction, sendTestReminderAction } from "@/app/negocio/actions";
import type { ReminderTemplate } from "@/lib/reminders";
import { ActionForm, Field, FieldError, SubmitButton } from "./form";
import { buttonClass, Card } from "./ui";
import { cn } from "@/lib/utils";

const CUSTOM = "custom";

type Current = { enabled: boolean; templateKey: string; title: string; body: string; intervalDays: number } | null;

/** Elegir el mensaje sugerido del rubro (o escribir uno), cada cuánto se manda y prenderlo. */
export function ReminderEditor({
  owner,
  businessName,
  categoryName,
  templates,
  intervals,
  current,
}: {
  owner: boolean;
  businessName: string;
  categoryName: string | null;
  templates: ReminderTemplate[];
  intervals: number[];
  current: Current;
}) {
  const first = templates[0];
  const [key, setKey] = useState(current?.templateKey ?? first.key);
  const [title, setTitle] = useState(current?.title ?? first.title);
  const [body, setBody] = useState(current?.body ?? first.body);
  const [days, setDays] = useState(current?.intervalDays ?? first.days);
  const [enabled, setEnabled] = useState(current?.enabled ?? false);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, startTest] = useTransition();

  const pick = (t: ReminderTemplate) => {
    setKey(t.key);
    setTitle(t.title);
    setBody(t.body);
    setDays(t.days);
  };
  const preview = (s: string) => s.replaceAll("{nombre}", "Lucía").replaceAll("{negocio}", businessName);
  const dayOptions = intervals.includes(days) ? intervals : [...intervals, days].sort((a, b) => a - b);

  return (
    <ActionForm action={saveReminderAction} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <fieldset disabled={!owner} className="space-y-6">
        <Card>
          <h2 className="font-display text-2xl">1. Elegí el mensaje</h2>
          <p className="mt-1 mb-4 text-sm text-stone-500">
            Sugeridos {categoryName ? `para ${categoryName.toLowerCase()}` : "para tu negocio"}. Después lo podés cambiar a tu gusto.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {templates.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => pick(t)}
                className={cn(
                  "relative rounded-2xl p-4 text-left ring-1 transition",
                  key === t.key ? "bg-brand-50 ring-2 ring-brand-500" : "bg-white ring-stone-200 hover:bg-stone-50",
                )}
              >
                {key === t.key && <Check className="absolute top-3 right-3 size-4 text-brand-700" />}
                <span className="block pr-6 font-semibold">{t.title}</span>
                <span className="mt-1 block text-sm text-stone-600">{preview(t.body)}</span>
                <span className="mt-2 block text-xs text-stone-400">Sugerido: cada {t.days} días</span>
              </button>
            ))}
          </div>
          <input type="hidden" name="templateKey" value={key} />
          <div className="mt-5">
            <Field label="Título" name="title">
              <input
                id="title"
                name="title"
                value={title}
                maxLength={60}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setKey(CUSTOM);
                }}
                className="input"
              />
            </Field>
            <Field label="Mensaje" name="body" hint="Podés usar {nombre} (nombre de la clienta) y {negocio}. Máximo 180 caracteres.">
              <textarea
                id="body"
                name="body"
                value={body}
                maxLength={180}
                rows={3}
                onChange={(e) => {
                  setBody(e.target.value);
                  setKey(CUSTOM);
                }}
                className="input"
              />
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-2xl">2. ¿Cada cuánto?</h2>
          <p className="mt-1 mb-4 text-sm text-stone-500">Días desde la última visita de cada clienta. Si no vuelve, se le recuerda hasta 3 veces y después no se insiste más.</p>
          <div className="flex flex-wrap gap-2">
            {dayOptions.map((d) => (
              <label
                key={d}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-2 text-sm font-medium ring-1 transition",
                  days === d ? "bg-brand-900 text-cream ring-brand-900" : "bg-white text-stone-700 ring-stone-200 hover:bg-stone-50",
                )}
              >
                <input type="radio" name="intervalDays" value={d} checked={days === d} onChange={() => setDays(d)} className="sr-only" />
                {d === 7 ? "1 semana" : d === 14 ? "2 semanas" : d === 30 ? "1 mes" : d === 60 ? "2 meses" : d === 90 ? "3 meses" : `${d} días`}
              </label>
            ))}
          </div>
          <FieldError name="intervalDays" />
        </Card>

        <Card className="flex flex-wrap items-center gap-4">
          <label className="flex flex-1 cursor-pointer items-center gap-3">
            <input type="checkbox" name="enabled" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="peer sr-only" />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-stone-300 transition peer-checked:bg-emerald-600 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            <span>
              <b className="block">{enabled ? "Avisos automáticos prendidos" : "Avisos automáticos apagados"}</b>
              <span className="text-sm text-stone-500">Se revisa cada hora y se manda a quien le toque.</span>
            </span>
          </label>
          {owner && <SubmitButton pendingText="Guardando…">Guardar</SubmitButton>}
        </Card>
      </fieldset>

      {/* Vista previa, como le llega al celular */}
      <div className="space-y-3 lg:sticky lg:top-6 lg:self-start">
        <p className="text-sm font-medium text-stone-500">Así le llega a tus clientas</p>
        <div className="rounded-[2rem] bg-gradient-to-b from-brand-800 to-brand-900 p-4 pt-10 pb-24 shadow-xl">
          <div className="rounded-2xl bg-white/90 p-3 shadow backdrop-blur">
            <div className="flex items-center gap-2 text-[11px] text-stone-500">
              <BellRing className="size-3.5 text-brand-700" /> MIMO · ahora
            </div>
            <p className="mt-1 text-sm font-semibold text-stone-900">{preview(title) || "Título"}</p>
            <p className="text-sm text-stone-700">{preview(body) || "Mensaje"}</p>
          </div>
        </div>
        {owner && (
          <button
            type="button"
            disabled={testing}
            onClick={() =>
              startTest(async () => {
                const r = await sendTestReminderAction({ title, body });
                setTest(r.ok ? { ok: true, text: "¡Enviado! Fijate en tu celular." } : { ok: false, text: r.error });
              })
            }
            className={buttonClass({ variant: "secondary" }, "w-full")}
          >
            <Send className="size-4" /> {testing ? "Enviando…" : "Enviarme una prueba"}
          </button>
        )}
        {test && <p className={cn("text-sm", test.ok ? "text-emerald-700" : "text-red-600")}>{test.text}</p>}
      </div>
    </ActionForm>
  );
}
