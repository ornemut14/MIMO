import type { Metadata } from "next";
import { listCategories, listPublicBusinesses } from "@/lib/directory";
import { BusinessDirectory } from "@/components/business-directory";
import { DirectoryFilters } from "@/components/directory-filters";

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
      <div className="mt-8">
        <BusinessDirectory featured={list.featured} others={list.others} filtering={!!(q || category)} />
      </div>
    </div>
  );
}
