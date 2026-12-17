"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Gráficos livianos en SVG/HTML, sin librerías.
 * Paleta validada (CVD y contraste) sobre el fondo de la app #fffdfa:
 *   serie 1 caramelo #b8652c · serie 2 azul #257de0. El texto nunca lleva el color de la serie.
 */
export const SERIES = ["#b8652c", "#257de0"] as const;

const fmt = (n: number) => n.toLocaleString("es-AR");
const fmtDay = (d: string) => {
  const [, m, day] = d.split("-");
  return `${Number(day)}/${Number(m)}`;
};

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/** Tabla con los mismos datos (accesibilidad y para copiar). */
function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-xs text-stone-500 hover:text-stone-800">Ver tabla</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-xl ring-1 ring-stone-200">
        <table className="w-full text-left">
          <thead className="sticky top-0 bg-stone-50 text-xs text-stone-500">
            <tr>
              {head.map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={cn("px-3 py-1.5", j > 0 && "tabular-nums")}>
                    {typeof c === "number" ? fmt(c) : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

type Series = { name: string; values: number[] };

/**
 * Evolución por día: columnas (una serie) o líneas (dos series), con eje Y, cuadrícula
 * tenue y un tooltip que sigue al mouse/dedo.
 */
export function TimeChart({ days, series, kind = "columns", height = 180 }: { days: string[]; series: Series[]; kind?: "columns" | "lines"; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const clip = useId();
  // El SVG se dibuja al ancho real (no se escala), así el texto mantiene su tamaño.
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const pad = { l: 36, r: kind === "lines" ? 12 : 8, t: 10, b: 24 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const ticks = [0, max / 2, max];
  const n = days.length;
  const band = iw / n;
  const x = (i: number) => pad.l + band * i + band / 2;
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const barW = Math.min(24, Math.max(2, band - 2));
  const labelEvery = Math.ceil(n / Math.max(3, Math.floor(iw / 70)));

  const onMove = (e: React.PointerEvent) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.floor((px - pad.l) / band);
    setHover(i >= 0 && i < n ? i : null);
  };

  return (
    <div>
      {series.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-4 text-xs text-stone-600">
          {series.map((s, k) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded" style={{ background: SERIES[k] }} /> {s.name}
            </span>
          ))}
        </div>
      )}
      <div ref={ref} className="relative touch-pan-y" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block w-full" role="img" aria-label={series.map((s) => s.name).join(" y ")}>
          <defs>
            <clipPath id={clip}>
              <rect x={pad.l} y={pad.t - 4} width={iw} height={ih + 4} />
            </clipPath>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#ebe4dc" strokeWidth={1} />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="fill-stone-400 text-[11px] tabular-nums">
                {fmt(t)}
              </text>
            </g>
          ))}
          {days.map((d, i) =>
            i % labelEvery === 0 || i === n - 1 ? (
              <text key={d} x={x(i)} y={H - 6} textAnchor="middle" className="fill-stone-400 text-[11px]">
                {fmtDay(d)}
              </text>
            ) : null,
          )}
          {hover !== null && (
            <rect x={pad.l + band * hover} y={pad.t} width={band} height={ih} fill="#1b1410" opacity={0.04} />
          )}
          {kind === "columns"
            ? series[0].values.map((v, i) => {
                if (!v) return null;
                const h = Math.max(1, ih - (y(v) - pad.t));
                const r = Math.min(4, barW / 2, h);
                const x0 = x(i) - barW / 2;
                const y0 = pad.t + ih - h;
                // Punta redondeada, base recta.
                const d = `M${x0},${pad.t + ih} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + barW - r} Q${x0 + barW},${y0} ${x0 + barW},${y0 + r} V${pad.t + ih} Z`;
                return <path key={i} d={d} fill={SERIES[0]} opacity={hover === null || hover === i ? 1 : 0.55} />;
              })
            : series.map((s, k) => (
                <g key={s.name} clipPath={`url(#${clip})`}>
                  <polyline
                    points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                    fill="none"
                    stroke={SERIES[k]}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {hover !== null && <circle cx={x(hover)} cy={y(s.values[hover])} r={4} fill={SERIES[k]} stroke="#fffdfa" strokeWidth={2} />}
                </g>
              ))}
          <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih} y2={pad.t + ih} stroke="#d8cfc5" strokeWidth={1} />
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-32 -translate-x-1/2 rounded-xl bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-stone-200"
            style={{ left: `${Math.min(85, Math.max(15, (x(hover) / W) * 100))}%` }}
          >
            <p className="font-semibold text-stone-900">{fmtDay(days[hover])}</p>
            {series.map((s, k) => (
              <p key={s.name} className="mt-0.5 flex items-center justify-between gap-3 text-stone-600">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: SERIES[k] }} /> {s.name}
                </span>
                <b className="tabular-nums text-stone-900">{fmt(s.values[hover])}</b>
              </p>
            ))}
          </div>
        )}
      </div>
      <DataTable head={["Día", ...series.map((s) => s.name)]} rows={days.map((d, i) => [fmtDay(d), ...series.map((s) => s.values[i])])} />
    </div>
  );
}

/** Ranking en barras horizontales, con el valor al final de cada barra. */
export function BarList({ data, unit, max: limit = 8, empty = "Todavía no hay datos." }: { data: { label: string; value: number }[]; unit?: string; max?: number; empty?: string }) {
  const [all, setAll] = useState(false);
  if (!data.length || data.every((d) => !d.value)) return <p className="py-6 text-center text-sm text-stone-400">{empty}</p>;
  const total = data.reduce((a, d) => a + d.value, 0);
  const top = Math.max(...data.map((d) => d.value));
  const shown = all ? data : data.slice(0, limit);
  return (
    <div>
      <ul className="space-y-2.5">
        {shown.map((d) => (
          <li key={d.label} title={`${d.label}: ${fmt(d.value)}${unit ? ` ${unit}` : ""} (${Math.round((d.value / total) * 100)}%)`}>
            <div className="mb-1 flex justify-between gap-3 text-sm">
              <span className="truncate text-stone-700">{d.label}</span>
              <span className="shrink-0 font-semibold tabular-nums text-stone-900">{fmt(d.value)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-stone-100">
              <div className="h-full rounded-full" style={{ width: `${Math.max(2, (d.value / top) * 100)}%`, background: SERIES[0] }} />
            </div>
          </li>
        ))}
      </ul>
      {data.length > limit && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 text-xs font-medium text-stone-500 hover:text-stone-900">
          {all ? "Ver menos" : `Ver las ${data.length}`}
        </button>
      )}
      <DataTable head={["", unit ?? "Cantidad", "%"]} rows={data.map((d) => [d.label, d.value, `${Math.round((d.value / total) * 100)}%`])} />
    </div>
  );
}
