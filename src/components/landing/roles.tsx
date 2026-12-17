import Link from "next/link";
import { QrCode, ShieldCheck, Store, UserRound } from "lucide-react";
import { QrDownloadLinks } from "@/components/qr-download";
import { Reveal } from "./reveal";

/** Elegí cómo entrar: cliente (cuenta o registro), negocio (prueba gratis) o admin. */
export function LandingRoles({
  trialDays,
  appUrl,
  qrSvg,
  qrPng,
}: {
  trialDays: number;
  appUrl: string;
  qrSvg: string;
  qrPng: string;
}) {
  return (
    <section id="roles" className="relative border-t border-lux-text/10 bg-lux-bg py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-3">
            <span className="h-px w-10 bg-lux-accent" /> Elegí cómo entrar
          </p>
          <h2 className="mt-5 font-display text-5xl uppercase leading-[0.95] sm:text-6xl">
            Soy cliente, negocio <span className="italic normal-case text-lux-accent">o admin.</span>
          </h2>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          <Reveal>
            <div className="flex h-full flex-col rounded-[2rem] bg-lux-card p-7 ring-1 ring-lux-text/10">
              <UserRound className="size-7 text-lux-accent" strokeWidth={1.4} />
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-lux-accent">Para clientas</p>
              <h3 className="mt-2 font-display text-4xl">Soy cliente</h3>
              <p className="mt-3 flex-1 leading-relaxed text-lux-muted">
                Entrá con tu cuenta o creá una gratis y tené todas tus tarjetas de sellos en un solo lugar.
              </p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link
                  href="/ingresar"
                  className="inline-flex items-center justify-center rounded-full bg-lux-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-lux-bg transition hover:bg-lux-text"
                >
                  Entrar con mi cuenta
                </Link>
                <Link
                  href="/registro"
                  className="inline-flex items-center justify-center rounded-full border border-lux-text/30 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-lux-text transition hover:border-lux-accent"
                >
                  Crear cuenta
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex h-full flex-col rounded-[2rem] bg-gradient-to-br from-lux-accent/25 via-lux-card to-lux-bg p-7 ring-1 ring-lux-accent/50">
              <Store className="size-7 text-lux-accent" strokeWidth={1.4} />
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-lux-accent">Para negocios</p>
              <h3 className="mt-2 font-display text-4xl">Soy negocio</h3>
              <p className="mt-3 flex-1 leading-relaxed text-lux-muted">
                Probá <b className="text-lux-text">{trialDays} días gratis</b>, sin tarjeta de crédito, y armá la tarjeta de sellos de tu
                negocio en un minuto.
              </p>
              <div className="mt-7">
                <Link
                  href="/registro/negocio"
                  className="inline-flex w-full items-center justify-center rounded-full bg-lux-text px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-lux-bg transition hover:bg-lux-accent"
                >
                  Empezar prueba gratis
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="flex h-full flex-col rounded-[2rem] bg-lux-card p-7 ring-1 ring-lux-text/10">
              <ShieldCheck className="size-7 text-lux-accent" strokeWidth={1.4} />
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-lux-accent">Administración</p>
              <h3 className="mt-2 font-display text-4xl">Soy admin</h3>
              <p className="mt-3 flex-1 leading-relaxed text-lux-muted">
                Iniciá sesión con tu cuenta de administración para gestionar negocios, planes y pagos.
              </p>
              <div className="mt-7">
                <Link
                  href="/ingresar?next=/admin"
                  className="inline-flex w-full items-center justify-center rounded-full border border-lux-text/30 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-lux-text transition hover:border-lux-accent hover:text-lux-accent"
                >
                  Iniciar sesión admin
                </Link>
              </div>
            </div>
          </Reveal>
        </div>

        {/* QR para que las clientas entren a la app */}
        <Reveal delay={0.15}>
          <div
            id="qr-cliente"
            className="mt-6 flex flex-col items-center gap-8 rounded-[2rem] bg-lux-bg2 p-7 ring-1 ring-lux-text/10 sm:flex-row sm:p-10"
          >
            <div className="qr w-44 shrink-0 rounded-2xl bg-white p-3 shadow-2xl shadow-black/30 sm:w-52" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <div className="min-w-0 text-center sm:text-left">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-lux-accent">
                <QrCode className="size-4" /> QR para clientas
              </p>
              <h3 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                Escaneá y <span className="italic normal-case text-lux-accent">entrá a la app.</span>
              </h3>
              <p className="mt-3 max-w-lg text-lux-muted">
                Apuntá la cámara del celular al QR para entrar con tu cuenta o crear una nueva. También podés descargarlo para
                imprimirlo y colgarlo en tu local.
              </p>
              <p className="mt-3 truncate font-mono text-xs text-lux-muted/80">{appUrl}</p>
              <QrDownloadLinks svg={qrSvg} png={qrPng} filename="qr-clientes" dark className="mt-5 justify-center sm:justify-start" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
