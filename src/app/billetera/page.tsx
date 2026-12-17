import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, Gift, QrCode, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCardsForUser } from "@/lib/loyalty";
import { qrSvg } from "@/lib/qr";
import { clientQrUrl } from "@/lib/config";
import { cardProps } from "@/lib/views";
import { StampCard } from "@/components/stamp-card";
import { ButtonLink, Empty } from "@/components/ui";
import { InstallButton } from "@/components/pwa";
import { PushToggle } from "@/components/push-toggle";
import { vapidPublicKey } from "@/lib/push";

export const metadata: Metadata = { title: "Mis tarjetas" };

export default async function WalletPage() {
  const user = await requireUser();
  const [cards, svg] = await Promise.all([getCardsForUser(user.id), qrSvg(clientQrUrl(user.qrCode))]);
  const pending = cards.flatMap((c) => c.rewards.filter((r) => r.status === "unlocked").map((r) => ({ ...r, business: c.business.name })));
  const active = cards.filter((c) => c.card.status === "active");

  return (
    <div className="mx-auto max-w-xl lg:max-w-none">
      <p className="text-stone-500">Hola, {user.name.split(" ")[0]}</p>
      <h1 className="font-display text-4xl">Mis tarjetas</h1>

      <Link
        href="/billetera/qr"
        className="mt-6 flex items-center gap-4 rounded-3xl bg-ink p-4 pr-5 text-cream shadow-xl shadow-stone-900/10 transition active:scale-[.99]"
      >
        <div className="qr size-20 shrink-0 rounded-2xl bg-white p-1.5" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="flex-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
            <QrCode className="size-3.5" /> Tu QR
          </p>
          <p className="mt-1 text-lg font-semibold leading-snug">Mostralo en el negocio para sumar sellos</p>
        </div>
        <ChevronRight className="size-5 text-stone-400" />
      </Link>

      <PushToggle publicKey={vapidPublicKey()} banner />

      {pending.length > 0 && (
        <Link href="/billetera/premios" className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-gold/25 to-gold/5 p-4 ring-1 ring-gold/40">
          <span className="flex size-10 items-center justify-center rounded-full bg-gold text-brand-900">
            <Gift className="size-5" />
          </span>
          <span className="flex-1">
            <b className="block">
              {pending.length === 1 ? "Tenés 1 premio para usar" : `Tenés ${pending.length} premios para usar`}
            </b>
            <span className="text-sm text-stone-600">
              {pending[0].title} · {pending[0].business}
            </span>
          </span>
          <ChevronRight className="size-5 text-stone-400" />
        </Link>
      )}

      <div className="mt-8">
        {active.length === 0 ? (
          <Empty icon={<Search className="size-8" />} title="Todavía no tenés tarjetas">
            <p>Buscá tus negocios favoritos y sumate a su programa, o mostrá tu QR la próxima vez que vayas.</p>
            <ButtonLink href="/billetera/explorar" className="mt-5">
              Explorar negocios
            </ButtonLink>
          </Empty>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {active.map((c) => (
              <Link key={c.card.id} href={`/billetera/tarjeta/${c.card.id}`} className="block transition hover:-translate-y-0.5 active:scale-[.99]">
                <StampCard {...cardProps(c)} />
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <InstallButton />
      </div>
    </div>
  );
}
