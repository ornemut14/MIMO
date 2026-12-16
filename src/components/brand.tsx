import Link from "next/link";
import { Star } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-brand-800 to-brand-900 shadow-sm",
        className,
      )}
    >
      <span className="flex size-[58%] items-center justify-center rounded-full bg-gold ring-2 ring-brand-200">
        <Star className="size-[55%] fill-brand-900 text-brand-900" />
      </span>
    </span>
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
