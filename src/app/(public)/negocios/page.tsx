import type { Metadata } from "next";
import { listCategories, listPublicBusinesses } from "@/lib/directory";
import { PROVINCES, isProvinceSlug, provinceName } from "@/lib/provinces";
import { BusinessDirectory } from "@/components/business-directory";
import { DirectoryFilters } from "@/components/directory-filters";

export const metadata: Metadata = { title: "Negocios adheridos" };

export default async function PublicDirectory({ searchParams }: PageProps<"/negocios">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  const category = typeof sp.rubro === "string" ? sp.rubro : undefined;
  const province = isProvinceSlug(sp.provincia) ? sp.provincia : undefined;
  const [list, cats] = await Promise.all([listPublicBusinesses({ q, category, province }), listCategories()]);
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-5xl">Negocios adheridos</h1>
      <p className="mt-2 mb-8 text-stone-600">Sumate a sus tarjetas y juntá sellos y premios con un solo QR.</p>
      <DirectoryFilters action="/negocios" q={q} category={category} categories={cats} province={province} provinces={PROVINCES} />
      <div className="mt-8">
        <BusinessDirectory
          featured={list.featured}
          others={list.others}
          filtering={!!(q || category || province)}
          emptyMessage={province ? `Todavía no hay negocios adheridos en ${provinceName(province)}.` : undefined}
        />
      </div>
    </div>
  );
}
