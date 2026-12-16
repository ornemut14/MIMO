import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Brand } from "./brand";
import { BottomNav, SideNav, type NavItem } from "./nav";
import { logoutAction } from "@/app/(auth)/actions";

/**
 * Estructura común de los paneles: menú lateral en computadora y barra
 * inferior en el celular (como una app).
 */
export function AppShell({
  nav,
  mobileNav,
  children,
  aside,
  user,
  homeHref,
  switchLink,
  banner,
}: {
  nav: NavItem[];
  mobileNav?: NavItem[];
  children: ReactNode;
  aside?: ReactNode;
  user: { name: string; email: string };
  homeHref: string;
  switchLink?: { href: string; label: string };
  banner?: ReactNode;
}) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-stone-200 bg-white px-4 py-6 lg:flex">
        <Brand href={homeHref} className="px-2" />
        {aside && <div className="mt-6 px-2">{aside}</div>}
        <nav className="mt-6 flex-1">
          <SideNav items={nav} />
        </nav>
        {switchLink && (
          <Link href={switchLink.href} className="mb-3 rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50">
            {switchLink.label} →
          </Link>
        )}
        <div className="flex items-center gap-3 border-t border-stone-200 px-2 pt-4">
          <div className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-stone-500">{user.email}</p>
          </div>
          <form action={logoutAction}>
            <button title="Salir" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/70 bg-cream/85 px-4 pt-safe backdrop-blur-lg lg:hidden">
          <div className="flex h-14 items-center">
            <Brand href={homeHref} />
          </div>
          {switchLink && (
            <Link href={switchLink.href} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 ring-1 ring-stone-200">
              {switchLink.label}
            </Link>
          )}
        </header>
        {banner}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">{children}</main>
      </div>

      <BottomNav items={mobileNav ?? nav} />
    </div>
  );
}
