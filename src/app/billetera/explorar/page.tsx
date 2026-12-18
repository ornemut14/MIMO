import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listCategories, listPublicBusinesses } from "@/lib/directory";
import { provinceName } from "@/lib/provinces";
import { BusinessDirectory } from "@/components/business-directory";
import { DirectoryFilters } from "@/components/directory-filters";
import { ClientProvincePicker } from "@/components/province-picker";
import { NearMeButton } from "@/components/near-me";
import { parseNear } from "@/lib/geo";
import { locate } from "@/lib/georef";

export const metadata: Metadata = { title: "Explorar negocios" };

export default async function ExplorePage({ searchParams }: PageProps<"/billetera/explorar">) {
  const user = await requireUser("/billetera/explorar");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  const category = typeof sp.rubro === "string" ? sp.rubro : undefined;
  const near = parseNear(sp.cerca);
  // «Cerca mío»: los negocios de la provincia donde está ahora la clienta, por distancia.
  const here = near ? await locate(near.lat, near.lng) : null;
  const province = (near ? here?.province : user.province) ?? undefined;
  const cerca = near ? `${near.lat},${near.lng}` : undefined;
  const [list, cats] = await Promise.all([listPublicBusinesses({ q, category, province, near }), listCategories()]);
  const provinceLabel = provinceName(province);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl">Explorar</h1>
      <p className="mt-1 mb-5 text-stone-500">Negocios adheridos con tarjetas de beneficios.</p>

      <div className="mb-5 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm text-stone-600">
            <MapPin className="size-4 text-brand-600" />
            {near ? (
              <>
                Negocios de <b className="text-stone-900">{provinceLabel ?? "tu zona"}</b>, del más cercano al más lejano
              </>
            ) : provinceLabel ? (
              <>
                Mostrando negocios de <b className="text-stone-900">{provinceLabel}</b>
              </>
            ) : (
              "Elegí tu provincia para ver los negocios de tu zona."
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <NearMeButton action="/billetera/explorar" active={!!near} keep={{ q, rubro: category }} />
            {!near && <ClientProvincePicker value={user.province} />}
          </div>
        </div>
      </div>

      <DirectoryFilters action="/billetera/explorar" q={q} category={category} categories={cats} cerca={cerca} />
      <div className="mt-8">
        <BusinessDirectory
          featured={list.featured}
          others={list.others}
          filtering={!!(q || category || province)}
          near={!!near}
          emptyMessage={
            province && !q && !category
              ? `Todavía no hay negocios adheridos en ${provinceName(province)}.`
              : undefined
          }
        />
      </div>
    </div>
  );
}
