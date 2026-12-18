import type { Metadata } from "next";
import { listCategories, listPublicBusinesses } from "@/lib/directory";
import { PROVINCES, isProvinceSlug, provinceName } from "@/lib/provinces";
import { BusinessDirectory } from "@/components/business-directory";
import { DirectoryFilters } from "@/components/directory-filters";
import { NearMeButton } from "@/components/near-me";
import { parseNear } from "@/lib/geo";
import { locate } from "@/lib/georef";

export const metadata: Metadata = { title: "Negocios adheridos" };

export default async function PublicDirectory({ searchParams }: PageProps<"/negocios">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  const category = typeof sp.rubro === "string" ? sp.rubro : undefined;
  const near = parseNear(sp.cerca);
  const cerca = near ? `${near.lat},${near.lng}` : undefined;
  // «Cerca mío»: los negocios de la provincia donde está ahora la persona, por distancia.
  const here = near ? await locate(near.lat, near.lng) : null;
  const province = near ? (here?.province ?? undefined) : isProvinceSlug(sp.provincia) ? sp.provincia : undefined;
  const [list, cats] = await Promise.all([listPublicBusinesses({ q, category, province, near }), listCategories()]);
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-5xl">Negocios adheridos</h1>
      <p className="mt-2 mb-6 text-stone-600">Sumate a sus tarjetas y juntá sellos y premios con un solo QR.</p>
      <div className="mb-4">
        <NearMeButton action="/negocios" active={!!near} keep={{ q, rubro: category }} />
      </div>
      <DirectoryFilters action="/negocios" q={q} category={category} categories={cats} province={province} provinces={PROVINCES} cerca={cerca} />
      <div className="mt-8">
        <BusinessDirectory
          featured={list.featured}
          others={list.others}
          filtering={!!(q || category || province)}
          near={!!near}
          emptyMessage={province ? `Todavía no hay negocios adheridos en ${provinceName(province)}.` : undefined}
        />
      </div>
    </div>
  );
}
