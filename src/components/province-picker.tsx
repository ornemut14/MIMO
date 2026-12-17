"use client";

import { useRef } from "react";
import { setProvinceAction } from "@/app/billetera/actions";
import { PROVINCES } from "@/lib/provinces";

/** Selector de provincia del cliente: al cambiarlo se guarda y se refresca la lista. */
export function ClientProvincePicker({ value, next = "/billetera/explorar" }: { value: string | null; next?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} action={setProvinceAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="client-province" className="text-sm font-medium text-stone-600">
        Tu provincia
      </label>
      <select
        id="client-province"
        name="province"
        defaultValue={value ?? ""}
        onChange={() => ref.current?.requestSubmit()}
        className="input h-10 w-auto max-w-full py-0 pr-8 text-sm"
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
      <noscript>
        <button type="submit" className="text-sm font-semibold text-brand-700 underline">
          Ver
        </button>
      </noscript>
    </form>
  );
}
