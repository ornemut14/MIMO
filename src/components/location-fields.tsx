"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, LoaderCircle, LocateFixed, MapPin } from "lucide-react";
import { PROVINCES } from "@/lib/provinces";
import { Field } from "./form";

type Locality = { name: string; department: string | null; lat: number; lng: number };

/**
 * Provincia + ciudad del negocio, con sugerencias de localidades oficiales (Georef)
 * y un botón para tomar la ubicación exacta del local desde el celular.
 * Manda `province`, `city`, `lat` y `lng`; si la ciudad se escribe a mano, el servidor busca sus coordenadas.
 */
export function LocationFields({
  province: initialProvince = "",
  city: initialCity = "",
  lat: initialLat = null,
  lng: initialLng = null,
  disabled = false,
}: {
  province?: string | null;
  city?: string | null;
  lat?: number | null;
  lng?: number | null;
  disabled?: boolean;
}) {
  const [province, setProvince] = useState(initialProvince ?? "");
  const [city, setCity] = useState(initialCity ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat != null && initialLng != null ? { lat: initialLat, lng: initialLng } : null,
  );
  const [exact, setExact] = useState(false);
  const [options, setOptions] = useState<Locality[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const listId = useId();
  const typed = useRef(false);

  // Sugerencias mientras escribe (con una pausa corta para no pedir de más).
  useEffect(() => {
    if (!typed.current || !province || city.trim().length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/localidades?${new URLSearchParams({ provincia: province, q: city })}`, { signal: ctrl.signal });
        const data = (await res.json()) as { localities?: Locality[] };
        setOptions(data.localities ?? []);
        setActive(-1);
        setOpen(true);
      } catch {
        /* sin conexión o cancelado: se puede escribir igual */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [city, province]);

  function choose(l: Locality) {
    typed.current = false;
    setCity(l.name);
    setCoords({ lat: l.lat, lng: l.lng });
    setExact(false);
    setOpen(false);
  }

  function useMyLocation() {
    setGeoError("");
    if (!("geolocation" in navigator)) return setGeoError("Este navegador no puede compartir la ubicación.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        try {
          const res = await fetch(`/api/localidades?lat=${p.lat}&lng=${p.lng}`);
          const { place } = (await res.json()) as { place: { province: string; city: string | null } | null };
          if (!place) {
            setGeoError("No pudimos ubicar ese punto en Argentina. Elegí la ciudad de la lista.");
          } else {
            typed.current = false;
            setProvince(place.province);
            if (place.city) setCity(place.city);
            setCoords(p);
            setExact(true);
            setOpen(false);
          }
        } catch {
          setGeoError("No pudimos consultar la ubicación. Probá de nuevo o elegí la ciudad de la lista.");
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "No diste permiso para usar tu ubicación. Podés elegir la ciudad de la lista."
            : "No pudimos obtener tu ubicación. Elegí la ciudad de la lista.",
        );
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  return (
    <div className="sm:col-span-2">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Provincia" name="province">
          <select
            id="province"
            name="province"
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setCity("");
              setCoords(null);
              setExact(false);
            }}
            className="input"
            required
            disabled={disabled}
          >
            <option value="" disabled>
              Elegí tu provincia
            </option>
            {PROVINCES.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ciudad o localidad" name="city" hint={province ? "Escribí y elegí de la lista." : "Primero elegí la provincia."}>
          <div className="relative">
            <input
              id="city"
              name="city"
              value={city}
              autoComplete="off"
              role="combobox"
              aria-expanded={open && options.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              placeholder="Ej. Rivadavia"
              disabled={disabled || !province}
              className="input"
              onChange={(e) => {
                typed.current = true;
                setCity(e.target.value);
                setCoords(null);
                setExact(false);
              }}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              onFocus={() => options.length && typed.current && setOpen(true)}
              onKeyDown={(e) => {
                if (!open || !options.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, options.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter" && active >= 0) {
                  e.preventDefault();
                  choose(options[active]);
                } else if (e.key === "Escape") setOpen(false);
              }}
            />
            {open && options.length > 0 && (
              <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-stone-200">
                {options.map((l, i) => (
                  <li
                    key={`${l.name}-${l.department}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      choose(l);
                    }}
                    className={`cursor-pointer px-3 py-2 text-sm ${i === active ? "bg-brand-50" : "hover:bg-stone-50"}`}
                  >
                    <span className="font-medium">{l.name}</span>
                    {l.department && l.department !== l.name && <span className="text-stone-500"> · {l.department}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Field>
      </div>
      <input type="hidden" name="lat" value={coords?.lat ?? ""} />
      <input type="hidden" name="lng" value={coords?.lng ?? ""} />

      <div className="-mt-1 mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={disabled || locating}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-60"
        >
          {locating ? <LoaderCircle className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
          Estoy en el local: usar mi ubicación
        </button>
        {exact ? (
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <Check className="size-4" /> Ubicación exacta del local
          </span>
        ) : coords ? (
          <span className="inline-flex items-center gap-1 text-stone-500">
            <MapPin className="size-4" /> Ubicado en {city || "tu ciudad"}
          </span>
        ) : null}
      </div>
      {geoError && <p className="-mt-3 mb-5 text-sm text-amber-700">{geoError}</p>}
    </div>
  );
}
