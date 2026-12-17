import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { logoUrl } from "@/lib/views";
import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav";

const nav: NavItem[] = [
  { href: "/negocio", label: "Inicio", icon: "dashboard", exact: true },
  { href: "/negocio/escanear", label: "Escanear", icon: "scan" },
  { href: "/negocio/clientes", label: "Clientes", icon: "users" },
  { href: "/negocio/programas", label: "Tarjetas", icon: "card" },
  { href: "/negocio/actividad", label: "Actividad", icon: "activity" },
  { href: "/negocio/avisos", label: "Avisos push", icon: "bell" },
  { href: "/negocio/ajustes", label: "Ajustes", icon: "settings" },
];

const mobileNav: NavItem[] = [
  { href: "/negocio", label: "Inicio", icon: "dashboard", exact: true },
  { href: "/negocio/clientes", label: "Clientes", icon: "users" },
  { href: "/negocio/escanear", label: "Escanear", icon: "scan", highlight: true },
  { href: "/negocio/programas", label: "Tarjetas", icon: "card" },
  { href: "/negocio/ajustes", label: "Ajustes", icon: "settings" },
];

export default async function BusinessLayout({ children }: LayoutProps<"/negocio">) {
  const { user, business, access } = await requireBusiness();
  const logo = logoUrl(business.logoPath);

  const banner =
    !access.active ? (
      <Link href="/negocio/suscripcion" className="flex items-center justify-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-medium text-white">
        <AlertTriangle className="size-4" /> Tu suscripción está {access.label.toLowerCase()}. Activala para seguir cargando sellos →
      </Link>
    ) : access.tone === "warn" ? (
      <Link href="/negocio/suscripcion" className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-sm font-medium text-amber-900">
        <Clock className="size-4" /> {access.label}. Activá tu suscripción para no cortar el servicio →
      </Link>
    ) : undefined;

  return (
    <AppShell
      nav={nav}
      mobileNav={mobileNav}
      user={user}
      homeHref="/negocio"
      switchLink={{ href: "/billetera", label: "Mi billetera" }}
      banner={banner}
      aside={
        <div className="flex items-center gap-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="size-10 rounded-xl object-cover" />
          ) : (
            <span className="flex size-10 items-center justify-center rounded-xl font-display text-xl text-white" style={{ background: business.primaryColor }}>
              {business.name.slice(0, 1)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{business.name}</p>
            <Link href="/negocio/suscripcion" className="text-xs text-stone-500 hover:text-brand-700">
              {access.label}
            </Link>
          </div>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
