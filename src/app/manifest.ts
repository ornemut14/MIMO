import type { MetadataRoute } from "next";
import { APP_NAME, APP_SLOGAN } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${APP_NAME} · ${APP_SLOGAN}`,
    short_name: APP_NAME,
    description: `${APP_SLOGAN} Cercano, simpático y memorable. Tus tarjetas de sellos y premios de todos tus negocios favoritos, en un solo lugar.`,
    start_url: "/inicio",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f1ea",
    theme_color: "#f7f1ea",
    lang: "es-AR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Mi QR", url: "/billetera/qr" },
      { name: "Escanear cliente", url: "/negocio/escanear" },
    ],
  };
}
