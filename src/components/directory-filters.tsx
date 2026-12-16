import Link from "next/link";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Buscador y filtro por rubro (formulario GET: funciona sin JavaScript). */
export function DirectoryFilters({
  action,
  q,
  category,
  categories,
}: {
  action: string;
  q?: string;
  category?: string;
  categories: { slug: string; name: string }[];
}) {
  const href = (slug?: string, withoutQuery = false) => {
    const p = new URLSearchParams();
    if (q && !withoutQuery) p.set("q", q);
    if (slug) p.set("rubro", slug);
    const s = p.toString();
    return s ? `${action}?${s}` : action;
  };
  return (
    <div className="space-y-3">
      <form action={action} role="search" className="relative flex items-center">
        <Search className="pointer-events-none absolute left-4 size-5 text-stone-400" />
        {category && <input type="hidden" name="rubro" value={category} />}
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
      {(q || category) && (
        <p className="text-sm text-stone-500">
          {q ? (
            <>
              Resultados para <b className="text-stone-800">«{q}»</b>
              {category && <> en {categories.find((c) => c.slug === category)?.name ?? "este rubro"}</>}
            </>
          ) : (
            <>Mostrando {categories.find((c) => c.slug === category)?.name ?? "este rubro"}</>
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
