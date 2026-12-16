import Link from "next/link";
import { Search } from "lucide-react";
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
  const href = (slug?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (slug) p.set("rubro", slug);
    const s = p.toString();
    return s ? `${action}?${s}` : action;
  };
  return (
    <div className="space-y-3">
      <form action={action} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-stone-400" />
        {category && <input type="hidden" name="rubro" value={category} />}
        <input name="q" defaultValue={q} placeholder="Buscar por nombre" className="input h-12 pl-11" />
      </form>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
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
