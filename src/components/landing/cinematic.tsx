"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/** Frase enorme en itálica que se acerca con el scroll, al estilo de las webs de hotelería de lujo. */
export function Cinematic() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.86, 1, 1.08]);
  const y1 = useTransform(scrollYProgress, [0, 1], ["30%", "-30%"]);
  const y2 = useTransform(scrollYProgress, [0, 1], ["-20%", "25%"]);

  return (
    <section ref={ref} className="grain relative isolate flex min-h-[110vh] items-center overflow-hidden bg-lux-bg2">
      {/* "Fotografía" abstracta: luces cálidas desenfocadas que se mueven a distinta velocidad */}
      <motion.div
        aria-hidden
        style={reduce ? undefined : { y: y1 }}
        className="absolute -left-20 top-10 -z-10 h-[70%] w-[55%] rounded-full bg-gradient-to-br from-lux-accent/45 via-lux-accent2/30 to-transparent blur-[90px]"
      />
      <motion.div
        aria-hidden
        style={reduce ? undefined : { y: y2 }}
        className="absolute -right-24 bottom-0 -z-10 h-[60%] w-[50%] rounded-full bg-gradient-to-tl from-lux-accent2/50 via-lux-accent/20 to-transparent blur-[100px]"
      />

      <motion.div style={reduce ? undefined : { scale }} className="mx-auto w-full max-w-6xl px-5 text-center sm:px-8">
        <p className="eyebrow">La experiencia de tus clientas</p>
        <p className="mt-8 font-display text-[15vw] leading-[0.9] text-lux-text sm:text-8xl lg:text-[9rem]">
          Nada que <span className="italic text-lux-accent">imprimir.</span>
        </p>
        <p className="mt-2 font-display text-[15vw] italic leading-[0.9] text-lux-text/90 sm:text-8xl lg:text-[9rem]">Todo para volver.</p>
        <p className="mx-auto mt-10 max-w-lg text-lg text-lux-muted">
          Sin cartoncitos que se pierden ni sellos de goma. Cada visita queda guardada y cada premio, a un toque.
        </p>
      </motion.div>
    </section>
  );
}
