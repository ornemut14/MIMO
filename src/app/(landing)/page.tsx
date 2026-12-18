import Link from "next/link";
import { BarChart3, Gift, QrCode, Smartphone, Sparkles, Users } from "lucide-react";
import { APP_NAME, clientAppUrl } from "@/lib/config";
import { getSettings, trialLabel } from "@/lib/settings";
import { getFeaturedSnapshot } from "@/lib/featured";
import { SupportLinks } from "@/components/support";
import { listCategories } from "@/lib/directory";
import { fmtMoney } from "@/lib/utils";
import { PLANS, PLAN_IDS } from "@/lib/plans";
import { qrPng, qrSvg } from "@/lib/qr";
import { Hero } from "@/components/landing/hero";
import { LandingRoles } from "@/components/landing/roles";
import { ScrollStory } from "@/components/landing/scroll-story";
import { Cinematic } from "@/components/landing/cinematic";
import { SpotlightCard } from "@/components/landing/spotlight";
import { Reveal, WordsReveal } from "@/components/landing/reveal";

const FALLBACK_CATS = ["Peluquería", "Uñas", "Estética", "Barbería", "Pestañas", "Cejas", "Spa", "Maquillaje"];

export default async function Landing() {
  const [{ prices, trialDays, launchPromo, support }, spots, cats, clientQrSvg, clientQrPng] = await Promise.all([
    getSettings(),
    getFeaturedSnapshot(),
    listCategories(),
    qrSvg(clientAppUrl),
    qrPng(clientAppUrl, { dark: "#120d0a" }),
  ]);
  const rubros = cats.length ? cats.map((c) => c.name) : FALLBACK_CATS;
  const trialText = trialLabel(trialDays);
  const promo = launchPromo && spots.spotsLeft > 0;

  return (
    <>
      <Hero trialText={trialText} />

      {promo && (
        <Link
          href="/registro/negocio"
          className="group block border-y border-lux-accent/30 bg-lux-accent/10 px-5 py-4 text-center text-sm text-lux-text transition hover:bg-lux-accent/20"
        >
          <span className="mr-2 text-lux-accent">✦</span>
          <b className="uppercase tracking-[0.18em]">Lanzamiento</b> · {trialText} gratis y los primeros {spots.limit} negocios entran como{" "}
          <b className="text-lux-accent">Destacados</b> ·{" "}
          {spots.spotsLeft === 1 ? "¡queda 1 lugar!" : `quedan ${spots.spotsLeft} lugares`}
          <span className="ml-2 inline-block transition group-hover:translate-x-1">→</span>
        </Link>
      )}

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

      <LandingRoles trialText={trialText} appUrl={clientAppUrl} qrSvg={clientQrSvg} qrPng={clientQrPng} />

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
              { icon: Users, title: "Todo tu equipo", text: "Usá la misma cuenta en el celular de cada persona: todos escanean y cargan sellos a la vez." },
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

      {/* Planes */}
      <section id="precio" className="grain relative isolate overflow-hidden bg-lux-bg2 py-28 sm:py-36">
        <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lux-accent/15 blur-[140px]" />
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="text-center">
            <Reveal>
              <p className="eyebrow">Planes · {trialText} gratis para empezar</p>
            </Reveal>
            <h2 className="mt-6 font-display text-5xl uppercase leading-[0.95] sm:text-7xl">
              <WordsReveal text="Elegí cómo" /> <WordsReveal text="brillar." className="italic normal-case text-lux-accent" delay={0.15} />
            </h2>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-2">
            {PLAN_IDS.map((id, i) => {
              const plan = PLANS[id];
              const featured = id === "featured";
              return (
                <Reveal key={id} delay={0.1 + i * 0.12} className="h-full">
                  <div
                    className={`relative flex h-full flex-col rounded-[2rem] p-8 sm:p-10 ${
                      featured
                        ? "bg-gradient-to-br from-lux-accent/25 via-lux-card to-lux-bg ring-1 ring-lux-accent/60 shadow-[0_30px_100px_-30px_rgba(201,162,126,0.45)]"
                        : "bg-lux-bg/60 ring-1 ring-lux-text/10"
                    }`}
                  >
                    {featured && (
                      <span className="absolute -top-3.5 left-8 rounded-full bg-lux-accent px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-lux-bg">
                        ✦ Más visibilidad
                      </span>
                    )}
                    <p className={`text-[11px] font-semibold uppercase tracking-[0.3em] ${featured ? "text-lux-accent" : "text-lux-muted"}`}>Plan {plan.name}</p>
                    {launchPromo ? (
                      <>
                        <p className="mt-5 inline-flex self-start rounded-full bg-lux-accent/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-lux-accent ring-1 ring-lux-accent/40">
                          Oferta de lanzamiento
                        </p>
                        <p className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-1">
                          <span className="font-display text-7xl leading-none sm:text-8xl">$ 0</span>
                          <s className="mb-1.5 font-display text-3xl text-lux-muted decoration-lux-accent decoration-2 sm:text-4xl">{fmtMoney(prices[id])}</s>
                        </p>
                        <p className="mt-2 text-[11px] uppercase tracking-[0.3em] text-lux-muted">tu primer mes · por negocio</p>
                      </>
                    ) : (
                      <>
                        <p className="mt-5 font-display text-7xl leading-none sm:text-8xl">{fmtMoney(prices[id])}</p>
                        <p className="mt-2 text-[11px] uppercase tracking-[0.3em] text-lux-muted">por mes · por negocio</p>
                      </>
                    )}
                    <p className="mt-6 text-lux-text/85">{plan.tagline}</p>
                    <ul className="mt-6 flex-1 space-y-3 border-t border-lux-text/10 pt-6">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-3 text-[15px]">
                          <span className="text-lux-accent">✦</span> {f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/registro/negocio"
                      className={`mt-10 inline-flex justify-center rounded-full px-8 py-4 text-[12px] font-semibold uppercase tracking-[0.22em] transition ${
                        featured ? "bg-lux-accent text-lux-bg hover:bg-lux-text" : "border border-lux-text/30 text-lux-text hover:border-lux-text"
                      }`}
                    >
                      Empezar gratis
                    </Link>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <Reveal delay={0.3}>
            <p className="mt-10 text-center text-sm text-lux-muted">
              Pagás mes a mes con Mercado Pago, sin débito automático · Elegís tu plan en cada renovación · Para tus clientas, siempre gratis
            </p>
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
                  `Pagás mes a mes con Mercado Pago: ${fmtMoney(prices.basic)} el plan Común o ${fmtMoney(prices.featured)} el Destacado. Empezás con ${trialText} de prueba gratis. No hay débito automático: antes de cada vencimiento te avisamos, elegís el plan y tocás «Pagar».`,
                ],
                [
                  "¿Qué gano con el plan Destacado?",
                  "Tu negocio aparece arriba de todo en la app, en «Destacados del mes», con una tarjeta grande y tu marca. Hay solo 5 lugares exclusivos por mes: si están ocupados, entrás en una lista de prioridad para el mes siguiente. El orden de los destacados rota varias veces al día para que todos tengan su turno adelante.",
                ],
                [
                  "¿Puedo cancelar?",
                  "Sí: simplemente no renovás. Como no hay débito automático, nunca se te cobra nada que no hayas pagado vos, y seguís usando todo hasta el final del mes que ya pagaste.",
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
                href="/ingresar"
                className="rounded-full border border-lux-text/30 px-9 py-4 text-[12px] font-semibold uppercase tracking-[0.22em] text-lux-text transition hover:border-lux-text"
              >
                Soy cliente · entrar o crear cuenta
              </Link>
            </div>
          </Reveal>

          {/* Pie */}
          <div className="mt-32 flex flex-col items-center justify-between gap-6 border-t border-lux-text/10 pt-8 text-[11px] uppercase tracking-[0.25em] text-lux-muted sm:flex-row">
            <span className="font-display text-xl tracking-[0.18em] text-lux-text">{APP_NAME}</span>
            <nav className="flex flex-wrap justify-center gap-x-7 gap-y-2">
              <Link href="/negocios" className="hover:text-lux-text">Negocios</Link>
              <Link href="/registro/negocio" className="hover:text-lux-text">Registrar mi negocio</Link>
              <Link href="/ingresar?next=/admin" className="hover:text-lux-text">Admin</Link>
              <Link href="/terminos" className="hover:text-lux-text">Términos</Link>
              <Link href="/privacidad" className="hover:text-lux-text">Privacidad</Link>
            </nav>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <div className="mt-6 flex flex-col items-center gap-2 text-sm text-lux-muted">
            {(support.whatsappUrl || support.emailUrl) && <span className="text-[11px] uppercase tracking-[0.25em]">Soporte</span>}
            <SupportLinks support={support} className="justify-center" linkClassName="hover:text-lux-text" />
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
