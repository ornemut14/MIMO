import type { Metadata } from "next";
import { Store } from "lucide-react";
import { listCategories, listPublicBusinesses } from "@/lib/directory";
import { BusinessTile } from "@/components/business-tile";
import { DirectoryFilters } from "@/components/directory-filters";
import { Empty } from "@/components/ui";

export const metadata: Metadata = { title: "Negocios adheridos" };

export default async function PublicDirectory({ searchParams }: PageProps<"/negocios">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  const category = typeof sp.rubro === "string" ? sp.rubro : undefined;
  const [list, cats] = await Promise.all([listPublicBusinesses({ q, category }), listCategories()]);
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-5xl">Negocios adheridos</h1>
      <p className="mt-2 mb-8 text-stone-600">Sumate a sus tarjetas y juntá sellos y premios con un solo QR.</p>
      <DirectoryFilters action="/negocios" q={q} category={category} categories={cats} />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {list.map((b) => (
          <BusinessTile key={b.id} b={b} />
        ))}
      </div>
      {list.length === 0 && <Empty icon={<Store className="size-8" />} title="No encontramos negocios" />}
    </div>
  );
}
