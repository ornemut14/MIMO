import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

/** Logo oficial de MIMO (public/mimo-logo.jpg). */
export function BrandMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/mimo-logo.jpg"
      alt=""
      aria-hidden
      className={cn("size-10 shrink-0 rounded-[12px] object-cover shadow-sm ring-1 ring-brand-200/70", className)}
    />
  );
}

export function Brand({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="font-display text-2xl leading-none">{APP_NAME}</span>
    </Link>
  );
}
