import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import { APP_NAME, APP_SLOGAN } from "@/lib/config";
import { PwaRegister } from "@/components/pwa";
import { Tracker } from "@/components/tracker";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${APP_SLOGAN}`, template: `%s · ${APP_NAME}` },
  description: `${APP_SLOGAN} Cercano, simpático y memorable. Tarjetas de sellos digitales para peluquerías, manicuras, centros de estética y profesionales. Tus clientes juntan sellos y premios desde el celular.`,
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f7f1ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${geist.variable} ${display.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <PwaRegister />
        <Tracker />
      </body>
    </html>
  );
}
