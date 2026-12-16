import type { Metadata } from "next";
import { Store } from "lucide-react";
import { listCategories, listPublicBusinesses } from "@/lib/directory";
import { BusinessTile } from "@/components/business-tile";
import { DirectoryFilters } from "@/components/directory-filters";
import { Empty } from "@/components/ui";

export const metadata: Metadata = { title: "Explorar negocios" };

export default async function ExplorePage({ searchParams }: PageProps<"/billetera/explorar">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  const category = typeof sp.rubro === "string" ? sp.rubro : undefined;
  const [list, cats] = await Promise.all([listPublicBusinesses({ q, category }), listCategories()]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl">Explorar</h1>
      <p className="mt-1 mb-6 text-stone-500">Negocios adheridos con tarjetas de beneficios.</p>
      <DirectoryFilters action="/billetera/explorar" q={q} category={category} categories={cats} />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {list.map((b) => (
          <BusinessTile key={b.id} b={b} />
        ))}
      </div>
      {list.length === 0 && (
        <Empty icon={<Store className="size-8" />} title="No encontramos negocios">
          Probá con otro nombre o rubro.
        </Empty>
      )}
    </div>
  );
}
