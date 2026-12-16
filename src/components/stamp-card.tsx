import { Check, Coffee, Crown, Gem, Gift, Heart, Scissors, Sparkles, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export const STAMP_ICON_MAP = {
  star: Star,
  heart: Heart,
  scissors: Scissors,
  nail: Gem,
  sparkle: Sparkles,
  crown: Crown,
  coffee: Coffee,
  check: Check,
} as const;

export const STAMP_ICON_LABELS: Record<keyof typeof STAMP_ICON_MAP, string> = {
  star: "Estrella",
  heart: "Corazón",
  scissors: "Tijera",
  nail: "Gema",
  sparkle: "Brillos",
  crown: "Corona",
  coffee: "Taza",
  check: "Tilde",
};

export type StampCardProps = {
  programName: string;
  businessName: string;
  logoUrl?: string | null;
  bgColor: string;
  fgColor: string;
  accentColor: string;
  icon: keyof typeof STAMP_ICON_MAP;
  total: number;
  stamps: number;
  milestones: { stampsRequired: number; title: string }[];
  /** Texto chico arriba a la derecha (ej. "Tarjeta 2"). */
  tag?: string;
  className?: string;
  compact?: boolean;
  /** Sellos que se están por sumar: se muestran punteados, distintos de los ya cargados. */
  adding?: number;
};

/** Tarjeta de sellos con la identidad visual del negocio. Sirve en servidor y en navegador. */
export function StampCard(p: StampCardProps) {
  const Icon = STAMP_ICON_MAP[p.icon] ?? Star;
  // Filas parejas: 8 → 4+4, 10 → 5+5, 12 → 6+6.
  const cols = p.total <= 6 ? p.total : p.total <= 8 ? 4 : p.total <= 10 ? 5 : p.total <= 12 ? 6 : 7;
  const next = p.milestones.filter((m) => m.stampsRequired > p.stamps).sort((a, b) => a.stampsRequired - b.stampsRequired)[0];
  const missing = next ? next.stampsRequired - p.stamps : 0;

  return (
    <div
      className={cn("relative overflow-hidden rounded-3xl p-5 shadow-lg", p.className)}
      style={{ background: p.bgColor, color: p.fgColor }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full opacity-15"
        style={{ background: p.accentColor }}
      />
      <div className="relative flex items-center gap-3">
        {p.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.logoUrl} alt="" className="size-11 rounded-xl bg-white object-cover" />
        ) : (
          <div
            className="flex size-11 items-center justify-center rounded-xl text-lg font-bold"
            style={{ background: p.accentColor, color: p.bgColor }}
          >
            {p.businessName.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold uppercase tracking-wider opacity-75">{p.businessName}</p>
          <p className="truncate text-lg font-bold leading-tight">{p.programName}</p>
        </div>
        {p.tag && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold">{p.tag}</span>}
      </div>

      <div
        className={cn("relative mt-5 grid", p.compact ? "gap-1.5" : "gap-2.5")}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: p.total }, (_, i) => {
          const n = i + 1;
          const filled = n <= p.stamps;
          const pending = !filled && n <= p.stamps + (p.adding ?? 0);
          const milestone = p.milestones.find((m) => m.stampsRequired === n);
          return (
            <div
              key={n}
              title={milestone ? `Sello ${n}: ${milestone.title}` : `Sello ${n}`}
              className={cn(
                "relative mx-auto flex aspect-square w-full max-w-14 items-center justify-center rounded-full border-2 transition",
                pending && "animate-pulse border-dashed",
              )}
              style={{
                borderColor: filled || pending ? p.accentColor : `${p.fgColor}40`,
                background: filled ? p.accentColor : pending ? `${p.accentColor}33` : "transparent",
                color: filled ? p.bgColor : pending ? p.accentColor : `${p.fgColor}80`,
              }}
            >
              {filled || pending ? (
                <Icon className="size-1/2" strokeWidth={2.5} />
              ) : milestone ? (
                <Gift className="size-1/2" />
              ) : (
                <span className="text-xs font-semibold">{n}</span>
              )}
              {milestone && (filled || pending) && (
                <Gift
                  className="absolute -right-1 -top-1 size-4 rounded-full p-0.5"
                  style={{ background: p.fgColor, color: p.bgColor }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-3 text-sm">
        <p className="font-semibold tabular-nums">
          {p.stamps} / {p.total} sellos
        </p>
        <p className="text-right opacity-80">
          {next
            ? `${missing === 1 ? "Falta 1 sello" : `Faltan ${missing} sellos`} para: ${next.title}`
            : p.stamps >= p.total
              ? "¡Tarjeta completa!"
              : ""}
        </p>
      </div>
    </div>
  );
}
