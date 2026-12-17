"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { cn } from "@/lib/utils";

/** Barra superior: transparente sobre el hero y con vidrio oscuro al bajar. */
export function LandingNav({ appName, slogan, loggedIn }: { appName: string; slogan: string; loggedIn: boolean }) {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 40));

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 pt-safe transition-colors duration-500",
        solid ? "border-b border-lux-text/10 bg-lux-bg/75 backdrop-blur-xl" : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="group leading-none">
          <span className="block font-display text-xl uppercase tracking-[0.16em] text-lux-text sm:text-2xl sm:tracking-[0.18em]">{appName}</span>
          <span className="mt-1 hidden text-[9px] uppercase tracking-[0.28em] text-lux-muted sm:block">{slogan}</span>
        </Link>

        <nav className="hidden items-center gap-9 text-[11px] font-medium uppercase tracking-[0.25em] text-lux-text/70 lg:flex">
          <a href="#como-funciona" className="transition hover:text-lux-text">Cómo funciona</a>
          <a href="#beneficios" className="transition hover:text-lux-text">Beneficios</a>
          <a href="#precio" className="transition hover:text-lux-text">Precio</a>
          <Link href="/negocios" className="transition hover:text-lux-text">Negocios</Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          {loggedIn ? (
            <Link
              href="/inicio"
              className="whitespace-nowrap rounded-full border border-lux-text/30 px-4 py-2.5 sm:px-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-lux-text transition hover:border-lux-accent hover:bg-lux-accent hover:text-lux-bg"
            >
              Mi cuenta
            </Link>
          ) : (
            <>
              <Link href="/ingresar" className="px-2 text-[11px] font-medium uppercase tracking-[0.2em] text-lux-text/75 transition hover:text-lux-text">
                Soy cliente
              </Link>
              <Link
                href="/ingresar?next=/admin"
                className="hidden px-2 text-[11px] font-medium uppercase tracking-[0.2em] text-lux-text/50 transition hover:text-lux-text sm:inline"
              >
                Admin
              </Link>
              <Link
                href="/registro/negocio"
                className="whitespace-nowrap rounded-full border border-lux-text/30 px-4 py-2.5 sm:px-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-lux-text transition hover:border-lux-accent hover:bg-lux-accent hover:text-lux-bg"
              >
                Soy negocio
              </Link>
            </>
          )}
        </div>
      </div>
    </motion.header>
  );
}
