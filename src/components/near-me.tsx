"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LocateFixed, X } from "lucide-react";
import { roundCoord } from "@/lib/geo";

const KEY = "mimo:cerca";

/**
 * «Cerca mío»: pide la ubicación al navegador y ordena los negocios por distancia.
 * La ubicación no se guarda en ningún lado: viaja redondeada (~100 m) en la URL de la búsqueda.
 * Si ya dio permiso antes, se aplica sola la próxima vez que entra.
 */
export function NearMeButton({ action, active, keep = {} }: { action: string; active: boolean; keep?: Record<string, string | undefined> }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const urlWith = (cerca?: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) p.set(k, v);
    if (cerca) p.set("cerca", cerca);
    const s = p.toString();
    return s ? `${action}?${s}` : action;
  };

  function locate(silent = false) {
    if (!("geolocation" in navigator)) return !silent && setError("Este navegador no puede compartir la ubicación.");
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        localStorage.setItem(KEY, "1");
        router.replace(urlWith(`${roundCoord(pos.coords.latitude)},${roundCoord(pos.coords.longitude)}`), { scroll: false });
        setBusy(false);
      },
      (err) => {
        setBusy(false);
        if (err.code === err.PERMISSION_DENIED) localStorage.removeItem(KEY);
        if (!silent)
          setError(
            err.code === err.PERMISSION_DENIED
              ? "No diste permiso para usar tu ubicación. Podés activarlo desde el candado de la barra del navegador."
              : "No pudimos obtener tu ubicación. Probá de nuevo.",
          );
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 5 * 60_000 },
    );
  }

  // Si ya lo usó y el permiso sigue dado, se aplica solo.
  useEffect(() => {
    if (active || localStorage.getItem(KEY) !== "1" || !navigator.permissions) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((s) => s.state === "granted" && locate(true))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (active)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-ink py-1.5 pr-1.5 pl-3.5 text-sm font-semibold text-cream">
        <LocateFixed className="size-4" /> Cerca tuyo
        <button
          type="button"
          aria-label="Dejar de ordenar por cercanía"
          onClick={() => {
            localStorage.removeItem(KEY);
            router.replace(urlWith(), { scroll: false });
          }}
          className="ml-1 flex size-6 items-center justify-center rounded-full hover:bg-white/15"
        >
          <X className="size-3.5" />
        </button>
      </span>
    );

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => locate()}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-60"
      >
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
        Cerca mío
      </button>
      {error && <span className="text-xs text-amber-700">{error}</span>}
    </span>
  );
}
