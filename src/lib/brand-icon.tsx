import { ImageResponse } from "next/og";

/** Ícono de la app: una tarjeta espresso con un sello caramelo. Se genera en PNG al vuelo. */
export function brandIcon(size: number, opts: { maskable?: boolean; rounded?: boolean } = {}) {
  const pad = opts.maskable ? size * 0.18 : 0;
  const inner = size - pad * 2;
  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: opts.maskable ? "#1b1410" : "transparent",
        }}
      >
        <div
          style={{
            width: inner,
            height: inner,
            borderRadius: opts.rounded === false || opts.maskable ? 0 : inner * 0.24,
            background: "linear-gradient(140deg, #4a3428 0%, #2a1e18 60%, #1b1410 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: inner * 0.56,
              height: inner * 0.56,
              borderRadius: "50%",
              border: `${Math.max(2, inner * 0.035)}px solid #e7d2bb`,
              background: "#c9a27e",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width={inner * 0.3} height={inner * 0.3} viewBox="0 0 24 24" fill="#1b1410">
              <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z" />
            </svg>
          </div>
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
