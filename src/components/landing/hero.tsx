"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { StampCard } from "@/components/stamp-card";
import { APP_SLOGAN } from "@/lib/config";

const EASE = [0.22, 1, 0.36, 1] as const;

export const LUX_CARD = { bgColor: "#2a1e18", fgColor: "#f2e8dc", accentColor: "#c9a27e" };

/** Portada: título enorme en serif y la tarjeta flotando en 3D, que sigue al mouse. */
export function Hero({ trialDays }: { trialDays: number }) {
  const reduce = useReducedMotion();
  const [stamps, setStamps] = useState(reduce ? 5 : 0);

  // Los sellos se van "estampando" solos al entrar.
  useEffect(() => {
    if (reduce) return;
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setStamps(n);
      if (n >= 5) clearInterval(id);
    }, 420);
    return () => clearInterval(id);
  }, [reduce]);

  // Inclinación 3D según la posición del mouse.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 18 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [12, -12]), { stiffness: 120, damping: 18 });
  function onMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  // Al bajar, el hero se aleja y se oscurece.
  const { scrollY } = useScroll();
  const heroScale = useTransform(scrollY, [0, 700], [1, 0.92]);
  const heroOpacity = useTransform(scrollY, [0, 600], [1, 0.2]);

  return (
    <section className="grain relative isolate flex min-h-dvh items-center overflow-hidden bg-lux-bg pt-24">
      {/* Luces cálidas de fondo */}
      <div aria-hidden className="absolute -left-40 top-1/4 -z-10 size-[620px] rounded-full bg-lux-accent2/30 blur-[140px]" />
      <div aria-hidden className="absolute -right-32 bottom-0 -z-10 size-[520px] rounded-full bg-lux-accent/20 blur-[140px]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-lux-bg" />

      <motion.div
        style={reduce ? undefined : { scale: heroScale, opacity: heroOpacity }}
        className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 pb-20 sm:px-8 lg:grid-cols-[1.15fr_1fr]"
      >
        <div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
            className="eyebrow flex items-center gap-3"
          >
            <span className="h-px w-10 bg-lux-accent" /> {APP_SLOGAN}
          </motion.p>

          <h1 className="mt-7 font-display uppercase leading-[0.92] text-lux-text">
            {["Clientes", "que vuelven,"].map((line, i) => (
              <span key={line} className="-mt-[0.2em] block overflow-hidden pt-[0.2em] pb-[0.1em]">
                <motion.span
                  className="block text-[13vw] sm:text-7xl lg:text-[5.6rem] xl:text-8xl"
                  initial={{ y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1.1, delay: 0.3 + i * 0.12, ease: EASE }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
            <span className="-mt-[0.2em] block overflow-hidden pt-[0.2em] pb-[0.14em]">
              <motion.span
                className="block text-[13vw] normal-case italic text-lux-accent sm:text-7xl lg:text-[5.6rem] xl:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 1.1, delay: 0.54, ease: EASE }}
              >
                sello a sello.
              </motion.span>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.85, ease: EASE }}
            className="mt-8 max-w-md text-[17px] leading-relaxed text-lux-muted"
          >
            La tarjeta de sellos de tu negocio, ahora en el celular de tus clientas. Escaneás su QR, sumás sellos y el premio llega solo.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1, ease: EASE }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Link
              href="/registro/negocio"
              className="group inline-flex items-center gap-3 rounded-full bg-lux-text px-7 py-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-lux-bg transition hover:bg-lux-accent"
            >
              Probar {trialDays} días gratis
              <span className="transition group-hover:translate-x-1">→</span>
            </Link>
            <Link
              href="/registro/negocio"
              className="rounded-full border border-lux-text/30 px-7 py-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-lux-text transition hover:border-lux-text"
            >
              Soy cliente
            </Link>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.2 }}
            className="mt-5 text-xs tracking-wide text-lux-muted/70"
          >
            Sin tarjeta de crédito · Sin descargar nada · Cancelás cuando quieras
          </motion.p>
        </div>

        {/* Tarjeta 3D */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1.4, delay: 0.4, ease: EASE }}
          onMouseMove={reduce ? undefined : onMove}
          onMouseLeave={() => {
            mx.set(0);
            my.set(0);
          }}
          className="relative mx-auto w-full max-w-md [perspective:1200px]"
        >
          <div aria-hidden className="absolute inset-6 -z-10 rounded-[3rem] bg-lux-accent/25 blur-3xl" />
          <div className="animate-float">
          <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}>
            <StampCard
              {...LUX_CARD}
              programName="Club de belleza"
              businessName="Maison Beauty"
              icon="sparkle"
              total={8}
              stamps={stamps}
              milestones={[
                { stampsRequired: 4, title: "20% off en color" },
                { stampsRequired: 8, title: "Tratamiento de regalo" },
              ]}
              className="ring-1 ring-lux-text/10 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)]"
            />
            {/* Aviso flotante, como llega a la billetera */}
            <motion.div
              key={stamps}
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: stamps > 0 ? 1 : 0, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="absolute -bottom-7 -left-4 flex items-center gap-3 rounded-2xl border border-lux-text/10 bg-lux-bg2/90 px-4 py-3 text-sm text-lux-text shadow-2xl backdrop-blur-md sm:-left-10"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-lux-accent font-display text-lg text-lux-bg">+1</span>
              <span>
                <b className="block text-[13px] font-semibold">Sello sumado</b>
                <span className="text-xs text-lux-muted">Maison Beauty · ahora</span>
              </span>
            </motion.div>
          </motion.div>
          </div>
        </motion.div>
      </motion.div>

      {/* Indicador para bajar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[10px] uppercase tracking-[0.4em] text-lux-muted sm:flex"
      >
        Deslizá
        <span className="relative h-12 w-px overflow-hidden bg-lux-text/15">
          <motion.span
            className="absolute inset-x-0 top-0 h-1/2 bg-lux-accent"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </motion.div>
    </section>
  );
}
