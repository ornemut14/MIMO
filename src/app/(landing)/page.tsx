import Link from "next/link";
import { BarChart3, Gift, QrCode, Smartphone, Sparkles, Users } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/lib/directory";
import { fmtMoney } from "@/lib/utils";
import { Hero } from "@/components/landing/hero";
import { ScrollStory } from "@/components/landing/scroll-story";
import { Cinematic } from "@/components/landing/cinematic";
import { SpotlightCard } from "@/components/landing/spotlight";
import { Reveal, WordsReveal } from "@/components/landing/reveal";

const FALLBACK_CATS = ["Peluquería", "Uñas", "Estética", "Barbería", "Pestañas", "Cejas", "Spa", "Maquillaje"];

export default async function Landing() {
  const [{ price, regularPrice, launch, trialDays }, cats] = await Promise.all([getSettings(), listCategories()]);
  const rubros = cats.length ? cats.map((c) => c.name) : FALLBACK_CATS;

  return (
    <>
      <Hero trialDays={trialDays} />

      {/* Rubros en movimiento */}
      <section aria-label="Rubros" className="overflow-hidden border-y border-lux-text/10 bg-lux-bg py-7">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {[...rubros, ...rubros, ...rubros, ...rubros].map((r, i) => (
            <span key={i} className="flex items-center gap-12 font-display text-4xl uppercase sm:text-5xl">
              <span className={i % 2 ? "text-outline" : "text-lux-text/80"}>{r}</span>
              <span className="text-lg text-lux-accent">✦</span>
            </span>
          ))}
        </div>
      </section>

      <ScrollStory />

      <Cinematic />

      {/* Beneficios */}
      <section id="beneficios" className="relative bg-lux-bg py-28 sm:py-36">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-end">
            <h2 className="font-display text-5xl uppercase leading-[0.95] sm:text-7xl">
              <WordsReveal text="Pensado para" />
              <br />
              <WordsReveal text="tu salón." className="italic normal-case text-lux-accent" delay={0.15} />
            </h2>
            <Reveal delay={0.2}>
              <p className="max-w-lg text-lg text-lux-muted lg:ml-auto">
                Todo lo que necesitás para que tus clientas vuelvan, nada que te complique el día. Lo configurás en un minuto y lo usás con la cámara del celular.
              </p>
            </Reveal>
          </div>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Gift, title: "Premios a tu medida", text: "Descuentos, servicios gratis o regalos. Uno a mitad de camino, otro al final, o los dos." },
              { icon: Sparkles, title: "Tu marca, tu tarjeta", text: "Tu logo, tus colores y el ícono de sello que elijas. Se ve tuya, no nuestra." },
              { icon: Smartphone, title: "Se instala como app", text: "Vos y tus clientas la abren desde un ícono en el celular, sin pasar por ningún store." },
              { icon: Users, title: "Tu equipo incluido", text: "Sumá a quienes trabajan con vos para que escaneen y carguen sellos." },
              { icon: BarChart3, title: "Todo registrado", text: "Quién cargó cada sello, qué premios se entregaron y cuándo. Sin discusiones." },
              { icon: QrCode, title: "Clientas nuevas", text: "Compartí tu link en Instagram y la gente se suma sola a tu tarjeta." },
            ].map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 0.1}>
                <SpotlightCard className="h-full">
                  <div className="flex items-start justify-between">
                    <f.icon className="size-6 text-lux-accent" strokeWidth={1.4} />
                    <span className="font-display text-xl italic text-lux-text/25">0{i + 1}</span>
                  </div>
                  <h3 className="mt-10 font-display text-3xl">{f.title}</h3>
                  <p className="mt-3 leading-relaxed text-lux-muted">{f.text}</p>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Precio */}
      <section id="precio" className="grain relative isolate overflow-hidden bg-lux-bg2 py-28 sm:py-36">
        <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lux-accent/15 blur-[140px]" />
        <div className="mx-auto max-w-7xl px-5 text-center sm:px-8">
          <Reveal>
            <p className="eyebrow">{launch ? "Precio de lanzamiento · Todo incluido" : "Un solo plan · Todo incluido"}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-8 font-display text-[22vw] leading-none sm:text-[10rem]">{fmtMoney(price)}</p>
            <p className="mt-3 text-[11px] uppercase tracking-[0.35em] text-lux-muted">por mes · por negocio</p>
            {launch && (
              <p className="mx-auto mt-6 max-w-md text-lux-muted">
                <s className="text-lux-muted/70">{fmtMoney(regularPrice)}</s>{" "}
                <span className="text-lux-text">· Sumate ahora y mantenés este precio mientras sigas suscripto.</span>
              </p>
            )}
          </Reveal>
          <Reveal delay={0.2}>
            <ul className="mx-auto mt-14 grid max-w-3xl gap-px overflow-hidden rounded-3xl border border-lux-text/10 bg-lux-text/10 text-left sm:grid-cols-2">
              {["Tarjetas y premios ilimitados", "Clientas ilimitadas", "Escáner QR y equipo", "Tu logo y tus colores", `${trialDays} días de prueba gratis`, "Débito automático · cancelás cuando quieras"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-4 bg-lux-bg2 px-6 py-5">
                    <span className="text-lux-accent">✦</span> {t}
                  </li>
                ),
              )}
            </ul>
          </Reveal>
          <Reveal delay={0.3}>
            <Link
              href="/registro/negocio"
              className="mt-12 inline-flex items-center gap-3 rounded-full bg-lux-text px-9 py-4 text-[12px] font-semibold uppercase tracking-[0.22em] text-lux-bg transition hover:bg-lux-accent"
            >
              Empezar gratis →
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="bg-lux-bg py-28 sm:py-36">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
          <h2 className="font-display text-5xl uppercase leading-[0.95] sm:text-6xl">
            <WordsReveal text="Preguntas" />
            <br />
            <WordsReveal text="frecuentes" className="italic normal-case text-lux-accent" delay={0.1} />
          </h2>
          <Reveal>
            <div className="border-t border-lux-text/15">
              {[
                ["¿Necesito conocimientos técnicos?", `No. Si sabés usar WhatsApp, sabés usar ${APP_NAME}. Creás tu tarjeta en un minuto y escaneás con la cámara del celular.`],
                ["¿Mis clientas tienen que descargar una app?", "No. Entran a la web, crean su cuenta gratis y, si quieren, la agregan a la pantalla de inicio como una app."],
                ["¿Puedo poner mi logo y mis colores?", "Sí. Cada tarjeta lleva tu logo, tus colores y el ícono de sello que elijas."],
                ["¿Puedo dar más de un sello por visita?", "Sí. En cada visita elegís cuántos sellos cargar: por ejemplo, dos si la clienta vino acompañada."],
                ["¿Qué pasa cuando completan la tarjeta?", "Se habilita el premio, lo marcás como entregado cuando lo usa y automáticamente empieza una tarjeta nueva."],
                [
                  "¿Cómo se paga?",
                  `Cargás tu tarjeta una sola vez en Mercado Pago y se cobra sola cada mes, como Netflix: ${fmtMoney(price)} por mes. Si la cargás durante la prueba, no se cobra nada hasta que terminen tus ${trialDays} días gratis.`,
                ],
                [
                  "¿Puedo cancelar?",
                  "Cuando quieras, con un botón desde tu panel (o desvinculando la tarjeta en Mercado Pago). No se cobra más y seguís usando todo hasta el final del mes que ya pagaste.",
                ],
              ].map(([q, a]) => (
                <details key={q} className="group border-b border-lux-text/15 py-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-2xl transition hover:text-lux-accent sm:text-[1.7rem]">
                    {q}
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-lux-text/20 font-sans text-lg text-lux-muted transition duration-300 group-open:rotate-45 group-open:border-lux-accent group-open:text-lux-accent">
                      +
                    </span>
                  </summary>
                  <p className="mt-4 max-w-xl leading-relaxed text-lux-muted">{a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Cierre */}
      <section className="grain relative isolate overflow-hidden bg-lux-bg2">
        <div aria-hidden className="absolute -bottom-40 left-1/2 -z-10 size-[800px] -translate-x-1/2 rounded-full bg-lux-accent2/35 blur-[150px]" />
        <div className="mx-auto max-w-7xl px-5 pt-28 pb-16 text-center sm:px-8 sm:pt-36">
          <p className="eyebrow">Empezá hoy</p>
          <h2 className="mx-auto mt-8 max-w-5xl font-display text-6xl uppercase leading-[0.9] sm:text-8xl">
            <WordsReveal text="Premiá a quienes" />{" "}
            <WordsReveal text="te eligen." className="italic normal-case text-lux-accent" delay={0.2} />
          </h2>
          <Reveal delay={0.3}>
            <div className="mt-12 flex flex-wrap justify-center gap-4">
              <Link
                href="/registro/negocio"
                className="rounded-full bg-lux-text px-9 py-4 text-[12px] font-semibold uppercase tracking-[0.22em] text-lux-bg transition hover:bg-lux-accent"
              >
                Crear mi tarjeta gratis
              </Link>
              <Link
                href="/registro"
                className="rounded-full border border-lux-text/30 px-9 py-4 text-[12px] font-semibold uppercase tracking-[0.22em] text-lux-text transition hover:border-lux-text"
              >
                Soy clienta
              </Link>
            </div>
          </Reveal>

          {/* Pie */}
          <div className="mt-32 flex flex-col items-center justify-between gap-6 border-t border-lux-text/10 pt-8 text-[11px] uppercase tracking-[0.25em] text-lux-muted sm:flex-row">
            <span className="font-display text-xl tracking-[0.18em] text-lux-text">{APP_NAME}</span>
            <nav className="flex flex-wrap justify-center gap-x-7 gap-y-2">
              <Link href="/negocios" className="hover:text-lux-text">Negocios</Link>
              <Link href="/registro/negocio" className="hover:text-lux-text">Registrar mi negocio</Link>
              <Link href="/terminos" className="hover:text-lux-text">Términos</Link>
              <Link href="/privacidad" className="hover:text-lux-text">Privacidad</Link>
            </nav>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
        {/* Wordmark gigante de cierre, como en las webs de lujo */}
        <p aria-hidden className="pointer-events-none select-none text-center font-display text-[24vw] uppercase leading-[0.75] tracking-[0.04em] text-lux-text/[0.04]">
          {APP_NAME}
        </p>
      </section>
    </>
  );
}
