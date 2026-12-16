"use client";

import type { MouseEvent, ReactNode } from "react";

/** Tarjeta con un brillo que sigue al mouse (efecto "spotlight"). */
export function SpotlightCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  function onMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  }
  return (
    <div
      onMouseMove={onMove}
      className={`group relative overflow-hidden rounded-3xl border border-lux-text/10 bg-lux-bg2/60 p-8 transition-colors duration-500 hover:border-lux-accent/40 ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: "radial-gradient(420px circle at var(--x) var(--y), color-mix(in srgb, var(--color-lux-accent) 16%, transparent), transparent 60%)" }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
