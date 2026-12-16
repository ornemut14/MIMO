"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Gift, Loader2, Plus, Trash2 } from "lucide-react";
import { STAMP_ICON_LABELS, STAMP_ICON_MAP, StampCard } from "./stamp-card";
import { saveProgramAction, type ProgramInput } from "@/app/negocio/actions";
import { cn } from "@/lib/utils";

type RewardType = ProgramInput["rewards"][number]["type"];
type Reward = { key: string; id?: number; stampsRequired: number; type: RewardType; title: string; value: string };

const TYPES: { value: RewardType; label: string; unit?: "%" | "$" }[] = [
  { value: "percent", label: "Descuento %", unit: "%" },
  { value: "fixed", label: "Descuento $", unit: "$" },
  { value: "free_service", label: "Servicio gratis" },
  { value: "gift", label: "Regalo" },
  { value: "extra_service", label: "Servicio extra" },
  { value: "custom", label: "Otro" },
];

const THEMES = [
  { name: "Espresso", bg: "#2a1e18", fg: "#f2e8dc", accent: "#c9a27e" },
  { name: "Violeta", bg: "#241650", fg: "#ffffff", accent: "#d9a74a" },
  { name: "Negro y oro", bg: "#111111", fg: "#f5f5f4", accent: "#d9a74a" },
  { name: "Rosa", bg: "#fdf2f4", fg: "#4a1d2c", accent: "#c2547a" },
  { name: "Nude", bg: "#f3e9dc", fg: "#3b2a1a", accent: "#a47148" },
  { name: "Verde", bg: "#12372a", fg: "#f1f5f2", accent: "#9fd8b4" },
  { name: "Celeste", bg: "#e6f1fb", fg: "#0f2b46", accent: "#2f7fd1" },
  { name: "Blanco", bg: "#ffffff", fg: "#1b1410", accent: "#8b5e45" },
];

const k = () => Math.random().toString(36).slice(2);

export type ProgramEditorValue = Omit<ProgramInput, "rewards"> & {
  rewards: { id?: number; stampsRequired: number; type: RewardType; title: string; value: number | null }[];
};

export function ProgramEditor({
  initial,
  businessName,
  logoUrl,
}: {
  initial?: ProgramEditorValue;
  businessName: string;
  logoUrl: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const [name, setName] = useState(initial?.name ?? "Tarjeta de fidelización");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [total, setTotal] = useState(initial?.totalStamps ?? 8);
  const [icon, setIcon] = useState<keyof typeof STAMP_ICON_MAP>(initial?.stampIcon ?? "star");
  const [bg, setBg] = useState(initial?.bgColor ?? THEMES[0].bg);
  const [fg, setFg] = useState(initial?.fgColor ?? THEMES[0].fg);
  const [accent, setAccent] = useState(initial?.accentColor ?? THEMES[0].accent);
  const [terms, setTerms] = useState(initial?.terms ?? "");
  const [validity, setValidity] = useState(initial?.cardValidityDays ? String(initial.cardValidityDays) : "");
  const [isPublic, setIsPublic] = useState(initial?.isPublic ?? true);
  const [rewards, setRewards] = useState<Reward[]>(
    initial?.rewards.map((r) => ({ ...r, key: k(), value: r.value === null ? "" : String(r.value) })) ?? [
      { key: k(), stampsRequired: 4, type: "percent", title: "20% de descuento", value: "20" },
      { key: k(), stampsRequired: 8, type: "free_service", title: "Servicio gratis", value: "" },
    ],
  );
  const [previewStamps, setPreviewStamps] = useState(3);

  const update = (key: string, patch: Partial<Reward>) => setRewards((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function setTypeAndTitle(r: Reward, type: RewardType) {
    const auto = !r.title || TYPES.some((t) => r.title === autoTitle(t.value, r.value));
    update(r.key, { type, ...(auto ? { title: autoTitle(type, r.value) } : {}) });
  }

  function save() {
    setError("");
    setSaved(false);
    const sorted = [...rewards].sort((a, b) => a.stampsRequired - b.stampsRequired);
    start(async () => {
      const res = await saveProgramAction({
        id: initial?.id,
        name,
        description,
        totalStamps: total,
        stampIcon: icon,
        bgColor: bg,
        fgColor: fg,
        accentColor: accent,
        terms,
        cardValidityDays: validity ? Number(validity) : null,
        isPublic,
        rewards: sorted.map((r) => ({
          id: r.id,
          stampsRequired: r.stampsRequired,
          type: r.type,
          title: r.title,
          value: r.value === "" ? null : Number(r.value),
        })),
      });
      if (!res.ok) return setError(res.error);
      setSaved(true);
      if (!initial?.id) router.push(`/negocio/programas/${res.data.id}?creada=1`);
    });
  }

  const milestones = rewards.map((r) => ({ stampsRequired: r.stampsRequired, title: r.title || "Premio" }));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="mb-4 font-display text-2xl">1. La tarjeta</h2>
          <label className="label" htmlFor="name">Nombre</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="input" maxLength={120} />
          <label className="label mt-4" htmlFor="desc">Descripción corta (opcional)</label>
          <input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} className="input" maxLength={300} placeholder="Ej. Sumá un sello por cada visita" />

          <label className="label mt-4">Cantidad de sellos</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={3}
              max={20}
              value={total}
              onChange={(e) => {
                const t = Number(e.target.value);
                setTotal(t);
                setRewards((rs) => rs.map((r) => (r.stampsRequired > t ? { ...r, stampsRequired: t } : r)));
              }}
              className="flex-1 accent-brand-600"
            />
            <span className="w-12 text-center font-display text-3xl tabular-nums">{total}</span>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="font-display text-2xl">2. Premios</h2>
          <p className="mb-4 text-sm text-stone-500">Elegí en qué sello se gana cada premio: a mitad de tarjeta, al final o los dos.</p>
          <div className="space-y-3">
            {rewards
              .slice()
              .sort((a, b) => a.stampsRequired - b.stampsRequired)
              .map((r) => {
                const unit = TYPES.find((t) => t.value === r.type)?.unit;
                return (
                  <div key={r.key} className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <Gift className="size-4 text-brand-600" /> Al sello
                      </span>
                      <select
                        value={r.stampsRequired}
                        onChange={(e) => update(r.key, { stampsRequired: Number(e.target.value) })}
                        className="input h-10 w-20 py-1"
                        aria-label="Sello del premio"
                      >
                        {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <select value={r.type} onChange={(e) => setTypeAndTitle(r, e.target.value as RewardType)} className="input h-10 w-auto flex-1 py-1" aria-label="Tipo de premio">
                        {TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      {unit && (
                        <div className="relative w-24">
                          <input
                            type="number"
                            min={0}
                            value={r.value}
                            onChange={(e) => {
                              const auto = r.title === autoTitle(r.type, r.value);
                              update(r.key, { value: e.target.value, ...(auto ? { title: autoTitle(r.type, e.target.value) } : {}) });
                            }}
                            className="input h-10 py-1 pr-7"
                            aria-label="Valor"
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-400">{unit}</span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setRewards((rs) => rs.filter((x) => x.key !== r.key))}
                        className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Quitar premio"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <input
                      value={r.title}
                      onChange={(e) => update(r.key, { title: e.target.value })}
                      placeholder="Qué gana el cliente (ej. Corte gratis)"
                      className="input mt-2 h-10 py-1"
                      maxLength={120}
                      aria-label="Descripción del premio"
                    />
                  </div>
                );
              })}
          </div>
          {rewards.length < 10 && (
            <button
              type="button"
              onClick={() => {
                const used = new Set(rewards.map((r) => r.stampsRequired));
                const free = Array.from({ length: total }, (_, i) => total - i).find((n) => !used.has(n)) ?? total;
                setRewards((rs) => [...rs, { key: k(), stampsRequired: free, type: "gift", title: "", value: "" }]);
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              <Plus className="size-4" /> Agregar premio
            </button>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="mb-4 font-display text-2xl">3. Diseño</h2>
          <p className="label">Estilo</p>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => {
                  setBg(t.bg);
                  setFg(t.fg);
                  setAccent(t.accent);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm ring-1",
                  bg === t.bg && accent === t.accent ? "ring-2 ring-brand-600" : "ring-stone-200",
                )}
              >
                <span className="flex size-6 items-center justify-center rounded-full" style={{ background: t.bg }}>
                  <span className="size-2.5 rounded-full" style={{ background: t.accent }} />
                </span>
                {t.name}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {(
              [
                ["Fondo", bg, setBg],
                ["Texto", fg, setFg],
                ["Sellos", accent, setAccent],
              ] as const
            ).map(([label, value, set]) => (
              <label key={label} className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm ring-1 ring-stone-200">
                <input type="color" value={value} onChange={(e) => set(e.target.value)} className="size-7 cursor-pointer rounded border-0 bg-transparent" />
                {label}
              </label>
            ))}
          </div>
          <p className="label mt-4">Ícono del sello</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {(Object.keys(STAMP_ICON_MAP) as (keyof typeof STAMP_ICON_MAP)[]).map((key) => {
              const I = STAMP_ICON_MAP[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  title={STAMP_ICON_LABELS[key]}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl ring-1",
                    icon === key ? "bg-brand-50 text-brand-700 ring-2 ring-brand-600" : "text-stone-500 ring-stone-200 hover:bg-stone-50",
                  )}
                >
                  <I className="size-5" />
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="mb-4 font-display text-2xl">4. Condiciones</h2>
          <label className="label" htmlFor="validity">Vencimiento de cada tarjeta</label>
          <select id="validity" value={validity} onChange={(e) => setValidity(e.target.value)} className="input">
            <option value="">No vence</option>
            <option value="90">3 meses</option>
            <option value="180">6 meses</option>
            <option value="365">1 año</option>
          </select>
          <label className="label mt-4" htmlFor="terms">Condiciones (opcional)</label>
          <textarea
            id="terms"
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            rows={3}
            className="input"
            placeholder="Ej. Un sello por visita con servicio. Premios no acumulables con otras promociones."
          />
          <label className="mt-4 flex items-center gap-3 text-[15px]">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="size-5 accent-brand-600" />
            Los clientes pueden sumarse solos desde tu página
          </label>
        </section>
      </div>

      <div className="lg:sticky lg:top-8 lg:self-start">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">Vista previa</p>
        <StampCard
          programName={name || "Tu tarjeta"}
          businessName={businessName}
          logoUrl={logoUrl}
          bgColor={bg}
          fgColor={fg}
          accentColor={accent}
          icon={icon}
          total={total}
          stamps={Math.min(previewStamps, total)}
          milestones={milestones}
        />
        <label className="mt-3 flex items-center gap-3 text-sm text-stone-500">
          Simular sellos
          <input
            type="range"
            min={0}
            max={total}
            value={Math.min(previewStamps, total)}
            onChange={(e) => setPreviewStamps(Number(e.target.value))}
            className="flex-1 accent-brand-600"
          />
        </label>

        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{error}</p>}
        {saved && initial?.id && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Cambios guardados.</p>}
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-brand-900 text-base font-semibold text-cream shadow-lg shadow-brand-900/20 hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-5 animate-spin" />}
          {initial?.id ? "Guardar cambios" : "Crear tarjeta"}
        </button>
        {initial?.id && (
          <p className="mt-3 text-xs text-stone-500">
            Los cambios en la cantidad de sellos se aplican a las tarjetas nuevas. Las que ya están en curso terminan con sus condiciones.
          </p>
        )}
      </div>
    </div>
  );
}

function autoTitle(type: RewardType, value: string) {
  switch (type) {
    case "percent":
      return value ? `${value}% de descuento` : "Descuento";
    case "fixed":
      return value ? `$${value} de descuento` : "Descuento";
    case "free_service":
      return "Servicio gratis";
    case "gift":
      return "Regalo";
    case "extra_service":
      return "Servicio adicional gratis";
    default:
      return "";
  }
}
