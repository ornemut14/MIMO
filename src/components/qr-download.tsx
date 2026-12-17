/**
 * Botones para descargar un QR ya generado (PNG para imprimir, SVG nítido a cualquier tamaño).
 * Son links comunes: no necesita JavaScript.
 */
export function QrDownloadLinks({
  svg,
  png,
  filename,
  dark = false,
  className,
}: {
  svg: string;
  png: string;
  filename: string;
  dark?: boolean;
  className?: string;
}) {
  const svgHref = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const base = dark
    ? "inline-flex h-10 items-center rounded-full border border-lux-text/30 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-lux-text transition hover:border-lux-accent hover:text-lux-accent"
    : "inline-flex h-10 items-center rounded-xl px-3.5 text-sm font-semibold text-brand-700 hover:bg-brand-50";
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className ?? ""}`}>
      <a href={png} download={`${filename}.png`} className={base}>
        Descargar PNG
      </a>
      <a href={svgHref} download={`${filename}.svg`} className={base}>
        Descargar SVG
      </a>
    </div>
  );
}
