import Link from "next/link";
import { MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Buscador y filtro por rubro (formulario GET: funciona sin JavaScript). */
export function DirectoryFilters({
  action,
  q,
  category,
  categories,
  province,
  provinces,
  cerca,
}: {
  action: string;
  q?: string;
  category?: string;
  categories: { slug: string; name: string }[];
  province?: string;
  provinces?: readonly { slug: string; name: string }[];
  /** Coordenadas de «Cerca mío» (se conservan al buscar o cambiar de rubro). */
  cerca?: string;
}) {
  const href = (slug?: string, withoutQuery = false) => {
    const p = new URLSearchParams();
    if (q && !withoutQuery) p.set("q", q);
    if (slug) p.set("rubro", slug);
    if (province) p.set("provincia", province);
    if (cerca) p.set("cerca", cerca);
    const s = p.toString();
    return s ? `${action}?${s}` : action;
  };
  const provinceLabel = provinces?.find((p) => p.slug === province)?.name;
  const categoryLabel = categories.find((c) => c.slug === category)?.name;
  const filtering = !!(q || category || province);
  return (
    <div className="space-y-3">
      <form action={action} role="search" className="relative flex items-center">
        <Search className="pointer-events-none absolute left-4 size-5 text-stone-400" />
        {category && <input type="hidden" name="rubro" value={category} />}
        {province && <input type="hidden" name="provincia" value={province} />}
        {cerca && <input type="hidden" name="cerca" value={cerca} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Buscar negocio por nombre"
          aria-label="Buscar negocio por nombre"
          className="input h-13 rounded-full pr-28 pl-12 text-base shadow-sm shadow-stone-900/5 [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <Link
            href={href(category, true)}
            aria-label="Borrar búsqueda"
            className="absolute right-24 flex size-8 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="size-4" />
          </Link>
        )}
        <button type="submit" className="absolute right-1.5 h-10 rounded-full bg-brand-900 px-5 text-sm font-semibold text-cream transition hover:bg-brand-700">
          Buscar
        </button>
      </form>

      {provinces && provinces.length > 0 && !cerca && (
        <form action={action} className="flex flex-wrap items-center gap-2">
          {q && <input type="hidden" name="q" value={q} />}
          {category && <input type="hidden" name="rubro" value={category} />}
          <label htmlFor="filter-province" className="inline-flex items-center gap-1.5 text-sm text-stone-600">
            <MapPin className="size-4" /> Provincia
          </label>
          <select id="filter-province" name="provincia" defaultValue={province ?? ""} className="input h-10 w-auto max-w-full py-0 pr-8 text-sm">
            <option value="">Todas las provincias</option>
            {provinces.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          <button type="submit" className="h-10 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-50">
            Filtrar
          </button>
        </form>
      )}

      {filtering && (
        <p className="text-sm text-stone-500">
          {q ? (
            <>
              Resultados para <b className="text-stone-800">«{q}»</b>
              {category && <> en {categoryLabel ?? "este rubro"}</>}
            </>
          ) : category ? (
            <>Mostrando {categoryLabel ?? "este rubro"}</>
          ) : (
            <>Mostrando negocios de {provinceLabel ?? "esta provincia"}</>
          )}
          {" · "}
          <Link href={action} className="font-medium text-brand-700 underline-offset-2 hover:underline">
            Ver todos
          </Link>
        </p>
      )}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <Link
          href={href()}
          className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1", !category ? "bg-ink text-cream ring-ink" : "bg-white text-stone-600 ring-stone-200")}
        >
          Todos
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={href(c.slug)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1",
              category === c.slug ? "bg-ink text-cream ring-ink" : "bg-white text-stone-600 ring-stone-200",
            )}
          >
            {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
