"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  CreditCard,
  HeartPulse,
  Gift,
  Home,
  LayoutDashboard,
  QrCode,
  ScanLine,
  Search,
  Settings,
  Store,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  home: Home,
  wallet: Wallet,
  qr: QrCode,
  search: Search,
  user: User,
  dashboard: LayoutDashboard,
  scan: ScanLine,
  users: Users,
  gift: Gift,
  store: Store,
  card: CreditCard,
  activity: Activity,
  settings: Settings,
  bell: Bell,
  chart: BarChart3,
  pulse: HeartPulse,
};

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean; highlight?: boolean };

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}

/** Barra inferior tipo app (celular). */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/90 pb-safe backdrop-blur-lg lg:hidden">
      <ul className="mx-auto flex max-w-lg items-end">
        {items.map((item) => {
          const active = isActive(pathname, item);
          const Icon = ICONS[item.icon];
          if (item.highlight)
            return (
              <li key={item.href} className="flex flex-1 justify-center">
                <Link
                  href={item.href}
                  aria-label={item.label}
                  className="-mt-5 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-800 to-brand-900 text-gold shadow-lg shadow-brand-900/30 active:scale-95"
                >
                  <Icon className="size-6" />
                </Link>
              </li>
            );
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 pt-2.5 pb-1 text-[11px] font-medium transition",
                  active ? "text-brand-700" : "text-stone-500",
                )}
              >
                <span className={cn("rounded-full px-4 py-1 transition", active && "bg-brand-100")}>
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Menú lateral (computadora). */
export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(pathname, item);
        const Icon = ICONS[item.icon];
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition",
                active ? "bg-brand-100 text-brand-800" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
              )}
            >
              <Icon className="size-5" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
