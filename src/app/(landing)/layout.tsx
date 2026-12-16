import type { Metadata, Viewport } from "next";
import { getUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { LandingNav } from "@/components/landing/nav";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME} · Tarjetas de fidelización para negocios de belleza` },
};

export const viewport: Viewport = { themeColor: "#120d0a" };

/** La landing tiene su propia estética oscura, separada del resto de la app. */
export default async function LandingLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  return (
    <div className="flex min-h-dvh flex-col bg-lux-bg text-lux-text selection:bg-lux-accent selection:text-lux-bg">
      <LandingNav appName={APP_NAME} loggedIn={!!user} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
