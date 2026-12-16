import Link from "next/link";
import { ArrowRight, BarChart3, Check, Gift, Palette, QrCode, ScanLine, Smartphone, Sparkles, Users } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/lib/directory";
import { fmtMoney } from "@/lib/utils";
import { StampCard } from "@/components/stamp-card";
import { ButtonLink } from "@/components/ui";

export default async function Landing() {
  const [{ price, trialDays }, cats] = await Promise.all([getSettings(), listCategories()]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-40 left-1/2 -z-10 size-[700px] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-24 lg:pb-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
              <Sparkles className="size-3.5" /> Peluquerías, uñas, estética y más
            </p>
            <h1 className="mt-5 font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
              Clientes que vuelven, <span className="italic text-brand-700">sello a sello.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-stone-600">
              Creá la tarjeta de sellos digital de tu negocio en un minuto. Tus clientes la llevan en el celular, vos escaneás su QR y les cargás
              sellos y premios al instante.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/registro/negocio" size="lg">
                Probar {trialDays} días gratis <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/registro" variant="secondary" size="lg">
                Soy cliente
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-stone-500">Sin tarjeta de crédito · Sin papeles · Cancelás cuando quieras</p>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-brand-100 to-gold/20" />
            <StampCard
              programName="Club de belleza"
              businessName="Beauty Studio"
              bgColor="#241650"
              fgColor="#ffffff"
              accentColor="#d9a74a"
              icon="sparkle"
              total={8}
              stamps={5}
              milestones={[
                { stampsRequired: 4, title: "20% de descuento" },
                { stampsRequired: 8, title: "Servicio gratis" },
              ]}
              className="relative z-10 -rotate-3"
            />
            <StampCard
              programName="Manicura"
              businessName="Nail Studio"
              bgColor="#fdf2f4"
              fgColor="#4a1d2c"
              accentColor="#c2547a"
              icon="heart"
              total={6}
              stamps={2}
              milestones={[{ stampsRequired: 6, title: "Esmaltado gratis" }]}
              className="mt-5 ml-10 rotate-2"
              compact
            />
          </div>
        </div>
      </section>

      {/* Rubros */}
      <section className="border-y border-stone-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-8 gap-y-3 px-5 text-stone-500">
          {cats.slice(0, 8).map((c) => (
            <span key={c.id} className="font-display text-xl">
              {c.name}
            </span>
          ))}
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center font-display text-4xl sm:text-5xl">Así de simple</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-stone-600">Sin tarjetas de cartón que se pierden. Sin apps complicadas.</p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { icon: Palette, title: "Diseñá tu tarjeta", text: "Elegí cuántos sellos, qué premios (a mitad de camino, al final o los dos) y tus colores y logo." },
            { icon: QrCode, title: "Tu cliente muestra su QR", text: "Cada cliente tiene un QR único en su celular. Sirve para todos los negocios adheridos." },
            { icon: ScanLine, title: "Escaneás y guardás", text: "Tocás cuántos sellos sumar y listo: la tarjeta del cliente se actualiza en el momento." },
          ].map((s, i) => (
            <div key={s.title} className="rounded-3xl bg-white p-7 ring-1 ring-stone-200">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <s.icon className="size-5" />
                </span>
                <span className="font-display text-3xl text-stone-300">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-stone-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Funcionalidades */}
      <section className="bg-ink py-20 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl font-display text-4xl sm:text-5xl">Todo lo que necesitás para fidelizar, nada que te complique.</h2>
          <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Gift, title: "Premios a tu medida", text: "Descuentos, servicios gratis, regalos. Uno o varios por tarjeta." },
              { icon: Sparkles, title: "Sellos flexibles", text: "¿Vino acompañada? Sumale dos sellos. Vos decidís en cada visita." },
              { icon: Smartphone, title: "Se instala como app", text: "Vos y tus clientes la abren desde el ícono del celular, sin descargar nada del store." },
              { icon: Users, title: "Tu equipo incluido", text: "Sumá a tus empleados para que escaneen y carguen sellos." },
              { icon: BarChart3, title: "Todo registrado", text: "Quién cargó cada sello, qué premios se entregaron y cuándo." },
              { icon: QrCode, title: "Clientes nuevos", text: "Compartí tu link o QR en Instagram y la gente se suma sola a tu tarjeta." },
            ].map((f) => (
              <div key={f.title}>
                <f.icon className="size-6 text-gold" />
                <h3 className="mt-3 text-lg font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-stone-400">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Precio */}
      <section id="precio" className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-md rounded-[2rem] bg-white p-8 text-center shadow-xl shadow-brand-900/5 ring-1 ring-stone-200">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">Un solo plan, todo incluido</p>
          <p className="mt-4 font-display text-6xl">{fmtMoney(price)}</p>
          <p className="text-stone-500">por mes, por negocio</p>
          <ul className="mx-auto mt-6 max-w-xs space-y-2.5 text-left">
            {["Tarjetas y premios ilimitados", "Clientes ilimitados", "Escáner QR y equipo", "Tu logo y tus colores", `${trialDays} días de prueba gratis`].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <Check className="size-4 text-emerald-600" /> {t}
              </li>
            ))}
          </ul>
          <ButtonLink href="/registro/negocio" size="lg" className="mt-8 w-full">
            Empezar gratis
          </ButtonLink>
          <p className="mt-3 text-xs text-stone-500">Para los clientes es gratis.</p>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="mx-auto max-w-3xl px-5 pb-20">
        <h2 className="text-center font-display text-4xl">Preguntas frecuentes</h2>
        <div className="mt-8 divide-y divide-stone-200 rounded-3xl bg-white ring-1 ring-stone-200">
          {[
            ["¿Necesito conocimientos técnicos?", "No. Si sabés usar WhatsApp, sabés usar " + APP_NAME + ". Creás tu tarjeta en un minuto y escaneás con la cámara del celular."],
            ["¿Mis clientes tienen que descargar una app?", "No. Entran a la web, crean su cuenta gratis y, si quieren, la agregan a la pantalla de inicio como una app."],
            ["¿Puedo poner mi logo y mis colores?", "Sí. Cada tarjeta lleva tu logo, tus colores y el ícono de sello que elijas."],
            ["¿Puedo dar más de un sello por visita?", "Sí. En cada visita elegís cuántos sellos cargar: por ejemplo, dos si la clienta vino acompañada."],
            ["¿Qué pasa cuando un cliente completa la tarjeta?", "Se le habilita el premio, vos lo marcás como entregado cuando lo usa y automáticamente empieza una tarjeta nueva."],
            ["¿Cómo se paga? ¿Puedo cancelar?", `Después de los ${trialDays} días de prueba, ${fmtMoney(price)} por mes con débito automático de Mercado Pago. Cancelás cuando quieras.`],
          ].map(([q, a]) => (
            <details key={q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {q}
                <span className="text-xl text-stone-400 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-stone-600">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA final */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 px-8 py-16 text-center text-white">
          <h2 className="mx-auto max-w-2xl font-display text-4xl sm:text-5xl">Empezá hoy a premiar a quienes te eligen.</h2>
          <ButtonLink href="/registro/negocio" size="lg" variant="secondary" className="mt-8 border-0">
            Crear mi tarjeta gratis <ArrowRight className="size-4" />
          </ButtonLink>
          <p className="mt-4 text-sm text-white/70">
            ¿Sos cliente? <Link href="/registro" className="underline">Creá tu cuenta</Link> y juntá sellos en todos tus lugares favoritos.
          </p>
        </div>
      </section>
    </>
  );
}
