import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Casi todas las pantallas dependen del usuario que inició sesión: se renderizan
  // en cada pedido. Más simple de razonar que la caché de componentes.
  cacheComponents: false,
  // Genera un servidor autocontenido para Docker (.next/standalone). En Vercel no hace falta.
  output: process.env.VERCEL ? undefined : "standalone",
  poweredByHeader: false,
  experimental: {
    // Logos de hasta 2 MB en los formularios.
    serverActions: { bodySizeLimit: "3mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self)" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default nextConfig;
