import { requireSuperadmin } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav";

const nav: NavItem[] = [
  { href: "/admin", label: "Resumen", icon: "dashboard", exact: true },
  { href: "/admin/negocios", label: "Negocios", icon: "store" },
  { href: "/admin/estadisticas", label: "Estadísticas", icon: "chart" },
  { href: "/admin/monitoreo", label: "Monitoreo", icon: "pulse" },
  { href: "/admin/ajustes", label: "Planes y prueba", icon: "settings" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireSuperadmin();
  return (
    <AppShell nav={nav} user={user} homeHref="/admin" switchLink={{ href: "/billetera", label: "Mi billetera" }}>
      {children}
    </AppShell>
  );
}
