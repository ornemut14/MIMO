import { requireUser, getMembership } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { LiveRefresh } from "@/components/live-refresh";
import { VerifyBanner } from "@/components/verify-banner";
import type { NavItem } from "@/components/nav";

const nav: NavItem[] = [
  { href: "/billetera", label: "Tarjetas", icon: "wallet", exact: true },
  { href: "/billetera/explorar", label: "Explorar", icon: "search" },
  { href: "/billetera/qr", label: "Mi QR", icon: "qr", highlight: true },
  { href: "/billetera/premios", label: "Premios", icon: "gift" },
  { href: "/billetera/perfil", label: "Perfil", icon: "user" },
];

export default async function WalletLayout({ children }: LayoutProps<"/billetera">) {
  const user = await requireUser("/billetera");
  const membership = await getMembership(user.id);
  return (
    <AppShell
      nav={nav.map((n) => (n.highlight ? { ...n, highlight: false } : n))}
      mobileNav={nav}
      user={user}
      homeHref="/billetera"
      switchLink={
        user.isSuperadmin
          ? { href: "/admin", label: "Administración" }
          : membership
            ? { href: "/negocio", label: "Mi negocio" }
            : undefined
      }
      banner={!user.emailVerified ? <VerifyBanner email={user.email} /> : undefined}
    >
      <LiveRefresh />
      {children}
    </AppShell>
  );
}
