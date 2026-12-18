import Link from "next/link";
import { Gift, MapPin, Navigation } from "lucide-react";
import { logoUrl } from "@/lib/views";
import { provinceName } from "@/lib/provinces";
import { fmtDistance } from "@/lib/geo";

export type BusinessTileData = {
  slug: string;
  name: string;
  logoPath: string | null;
  primaryColor: string;
  address: string | null;
  province: string | null;
  city?: string | null;
  /** Solo con «Cerca mío». */
  distanceKm?: number | null;
  category: string | null;
  firstReward: string | null;
};

/** «Rivadavia, San Juan» o, sin ciudad, solo la provincia. */
export function placeLabel(b: Pick<BusinessTileData, "city" | "province">) {
  const province = provinceName(b.province);
  if (b.city && province && b.city !== province) return `${b.city}, ${province}`;
  return b.city || province;
}

/** Distancia desde la clienta (solo cuando usó «Cerca mío»). */
export function DistanceBadge({ km, className = "" }: { km?: number | null; className?: string }) {
  if (km == null) return null;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>
      <Navigation className="size-3" /> {fmtDistance(km)}
    </span>
  );
}

export function BusinessTile({ b }: { b: BusinessTileData }) {
  const logo = logoUrl(b.logoPath);
  return (
    <Link
      href={`/n/${b.slug}`}
      className="group flex min-w-0 items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-900/5"
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="size-14 shrink-0 rounded-2xl object-cover ring-1 ring-stone-200" />
      ) : (
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl font-display text-2xl text-white"
          style={{ background: b.primaryColor }}
        >
          {b.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-semibold group-hover:text-brand-700">{b.name}</span>
          <DistanceBadge km={b.distanceKm} className="bg-brand-50 text-brand-700" />
        </span>
        <span className="block truncate text-sm text-stone-500">
          {b.category}
          {placeLabel(b) && <> · {placeLabel(b)}</>}
          {b.address && (
            <>
              {" · "}
              <MapPin className="inline size-3.5 align-[-2px]" /> {b.address}
            </>
          )}
        </span>
        {b.firstReward && (
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-xs font-medium text-brand-700">
            <Gift className="size-3" /> {b.firstReward}
          </span>
        )}
      </span>
    </Link>
  );
}
