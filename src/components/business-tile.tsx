import Link from "next/link";
import { Gift, MapPin } from "lucide-react";
import { logoUrl } from "@/lib/views";
import { provinceName } from "@/lib/provinces";

export type BusinessTileData = {
  slug: string;
  name: string;
  logoPath: string | null;
  primaryColor: string;
  address: string | null;
  province: string | null;
  category: string | null;
  firstReward: string | null;
};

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
        <span className="block truncate font-semibold group-hover:text-brand-700">{b.name}</span>
        <span className="block truncate text-sm text-stone-500">
          {b.category}
          {b.province && <> · {provinceName(b.province)}</>}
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
