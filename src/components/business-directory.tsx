import Link from "next/link";
import { Crown, Gift, MapPin, Store } from "lucide-react";
import { logoUrl } from "@/lib/views";
import { BusinessTile, DistanceBadge, placeLabel, type BusinessTileData } from "./business-tile";
import { Empty } from "./ui";

type Item = BusinessTileData & { id: number };

/** Lo que ve el cliente al explorar: arriba los Destacados del mes, abajo el resto. */
export function BusinessDirectory({
  featured,
  others,
  filtering,
  emptyMessage,
  near = false,
}: {
  featured: Item[];
  others: Item[];
  filtering: boolean;
  emptyMessage?: string;
  /** Con «Cerca mío» la lista va por distancia, no rota. */
  near?: boolean;
}) {
  if (!featured.length && !others.length)
    return (
      <Empty icon={<Store className="size-8" />} title="No encontramos negocios">
        {emptyMessage ?? (filtering ? "Probá con otro nombre o rubro." : "Pronto vas a ver acá los negocios adheridos.")}
      </Empty>
    );

  return (
    <div className="space-y-10">
      {featured.length > 0 && (
        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                <Crown className="size-3.5" /> Exclusivos
              </p>
              <h2 className="font-display text-3xl">Destacados del mes</h2>
              <p className="mt-1 text-sm text-stone-500">
                {near
                  ? "Hasta 5 negocios exclusivos por mes en cada localidad · del más cercano al más lejano."
                  : "Hasta 5 negocios exclusivos por mes en cada localidad · el orden rota durante el día."}
              </p>
            </div>
          </div>
          {/* En el celular se deslizan de costado; en la compu, grilla. */}
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
            {featured.map((b) => (
              <FeaturedTile key={b.id} b={b} />
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section>
          {featured.length > 0 && <h2 className="mb-4 font-display text-3xl">{near ? "Cerca tuyo" : "Todos los negocios"}</h2>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {others.map((b) => (
              <BusinessTile key={b.id} b={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function FeaturedTile({ b }: { b: Item }) {
  const logo = logoUrl(b.logoPath);
  return (
    <Link
      href={`/n/${b.slug}`}
      className="grain group relative isolate flex w-[82%] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-brand-900 p-5 text-cream shadow-xl shadow-brand-900/15 transition hover:-translate-y-0.5 sm:w-auto"
    >
      <div aria-hidden className="absolute -right-10 -top-10 -z-10 size-40 rounded-full opacity-40 blur-2xl" style={{ background: b.primaryColor }} />
      <div className="flex items-start justify-between gap-3">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="size-16 rounded-2xl object-cover ring-2 ring-cream/20" />
        ) : (
          <span className="flex size-16 items-center justify-center rounded-2xl font-display text-3xl text-white ring-2 ring-cream/20" style={{ background: b.primaryColor }}>
            {b.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="flex flex-col items-end gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-900">
            <Crown className="size-3" /> Destacado
          </span>
          <DistanceBadge km={b.distanceKm} className="bg-cream/15 text-cream" />
        </span>
      </div>
      <div className="mt-8">
        <p className="font-display text-3xl leading-tight group-hover:text-gold">{b.name}</p>
        <p className="mt-1 truncate text-sm text-cream/70">
          {b.category}
          {placeLabel(b) && <> · {placeLabel(b)}</>}
          {b.address && (
            <>
              {" · "}
              <MapPin className="inline size-3.5 align-[-2px]" /> {b.address}
            </>
          )}
        </p>
        {b.firstReward && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-cream/10 px-3 py-1 text-xs font-medium text-cream ring-1 ring-cream/15">
            <Gift className="size-3.5 text-gold" /> {b.firstReward}
          </p>
        )}
      </div>
    </Link>
  );
}
