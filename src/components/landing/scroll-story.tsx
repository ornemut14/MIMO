"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { StampCard } from "@/components/stamp-card";
import { LUX_CARD } from "./hero";

const EASE = [0.22, 1, 0.36, 1] as const;

const STEPS = [
  { n: "01", title: "Tu clienta muestra su QR", text: "Uno solo, fijo, en su celular. Sirve para todos los negocios adheridos." },
  { n: "02", title: "Sumás sellos en un toque", text: "¿Vino acompañada? Le cargás dos. Vos decidís cuántos en cada visita." },
  { n: "03", title: "El premio se desbloquea solo", text: "A mitad de tarjeta, al final o los dos. Ella lo ve al instante." },
  { n: "04", title: "Y vuelve a empezar", text: "Entregás el premio, la tarjeta queda en su historial y arranca una nueva." },
];
const TOTAL = 8;
const MILESTONES = [
  { stampsRequired: 4, title: "20% off en color" },
  { stampsRequired: 8, title: "Tratamiento de regalo" },
];

/**
 * Sección "pegajosa": mientras se hace scroll, la tarjeta se queda fija y se va
 * llenando de sellos; los textos cambian en cada paso.
 */
export function ScrollStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [p, setP] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", setP);

  const step = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
  // 0 → 8 sellos entre el 5% y el 75% del recorrido; al final, tarjeta nueva.
  const filled = Math.max(0, Math.min(TOTAL, Math.round(((p - 0.05) / 0.7) * TOTAL)));
  const renewed = p > 0.86;
  const unlocked = MILESTONES.filter((m) => filled >= m.stampsRequired && !renewed);

  const rotate = useTransform(scrollYProgress, [0, 0.5, 1], [-6, 0, 4]);
  const progressWidth = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <section id="como-funciona" ref={ref} className="relative bg-lux-bg" style={{ height: reduce ? "auto" : "380vh" }}>
      <div className={reduce ? "py-24" : "sticky top-0 flex h-dvh items-center overflow-hidden"}>
        <div aria-hidden className="absolute right-0 top-1/3 -z-0 size-[480px] rounded-full bg-lux-accent2/20 blur-[130px]" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-6 px-5 pt-16 sm:gap-12 sm:px-8 lg:grid-cols-2 lg:pt-0">
          <div>
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-10 bg-lux-accent" /> Cómo funciona
            </p>
            <div className="relative mt-5 min-h-[11.5rem] sm:mt-8 sm:min-h-[13rem]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -30, filter: "blur(8px)" }}
                  transition={{ duration: 0.55, ease: EASE }}
                >
                  <span className="font-display text-5xl italic text-lux-accent/40 sm:text-7xl">{STEPS[step].n}</span>
                  <h2 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-lux-text sm:text-6xl">{STEPS[step].title}</h2>
                  <p className="mt-3 max-w-md text-base text-lux-muted sm:mt-5 sm:text-lg">{STEPS[step].text}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Indicador de pasos */}
            <div className="mt-4 flex max-w-sm items-center gap-3 sm:mt-10">
              {STEPS.map((s, i) => (
                <span key={s.n} className={`h-0.5 flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-lux-accent" : "bg-lux-text/15"}`} />
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md [perspective:1200px]">
            <div aria-hidden className="absolute inset-8 -z-10 rounded-[3rem] bg-lux-accent/20 blur-3xl" />
            <motion.div style={reduce ? undefined : { rotate }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={renewed ? "nueva" : "actual"}
                  initial={{ rotateY: -90, opacity: 0 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={{ rotateY: 90, opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <StampCard
                    {...LUX_CARD}
                    programName="Club de belleza"
                    businessName="Maison Beauty"
                    icon="sparkle"
                    total={TOTAL}
                    stamps={reduce ? 5 : renewed ? 0 : filled}
                    milestones={MILESTONES}
                    tag={renewed ? "Tarjeta 2" : undefined}
                    className="ring-1 ring-lux-text/10 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)]"
                  />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* Premios que se van desbloqueando */}
            <div className="mt-8 hidden space-y-3 sm:block">
              {MILESTONES.map((m) => {
                const on = unlocked.includes(m);
                return (
                  <motion.div
                    key={m.title}
                    animate={{ opacity: on ? 1 : 0.35, x: on ? 0 : 8 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-sm ${
                      on ? "border-lux-accent/60 bg-lux-accent/10 text-lux-text" : "border-lux-text/10 text-lux-muted"
                    }`}
                  >
                    <span className="font-medium">{m.title}</span>
                    <span className="text-[10px] uppercase tracking-[0.25em]">{on ? "¡Para usar!" : `${m.stampsRequired} sellos`}</span>
                  </motion.div>
                );
              })}
              {renewed && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-xs uppercase tracking-[0.3em] text-lux-accent">
                  Premios entregados · la tarjeta anterior queda en su historial
                </motion.p>
              )}
            </div>
          </div>
        </div>

        {!reduce && (
          <div className="absolute inset-x-0 bottom-0 h-px bg-lux-text/10">
            <motion.div className="h-full bg-lux-accent" style={{ width: progressWidth }} />
          </div>
        )}
      </div>
    </section>
  );
}
