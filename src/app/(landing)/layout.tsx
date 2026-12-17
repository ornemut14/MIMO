import type { Metadata, Viewport } from "next";
import { getUser } from "@/lib/auth";
import { APP_NAME, APP_SLOGAN } from "@/lib/config";
import { LandingNav } from "@/components/landing/nav";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME} · ${APP_SLOGAN}` },
  description: `${APP_SLOGAN} Cercano, simpático y memorable. Tarjetas de sellos digitales para peluquerías, manicuras, centros de estética y profesionales.`,
};

export const viewport: Viewport = { themeColor: "#120d0a" };

/** La landing tiene su propia estética oscura, separada del resto de la app. */
export default async function LandingLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  return (
    <div className="flex min-h-dvh flex-col bg-lux-bg text-lux-text selection:bg-lux-accent selection:text-lux-bg">
      <LandingNav appName={APP_NAME} slogan={APP_SLOGAN} loggedIn={!!user} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
