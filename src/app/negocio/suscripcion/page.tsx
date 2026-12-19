import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { CalendarClock, Crown } from "lucide-react";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { createPaymentLink, mercadoPagoEnabled } from "@/lib/mercadopago";
import { FEATURED_LIMIT, PLANS, PLAN_IDS, isPlan } from "@/lib/plans";
import { getBusinessWaitlist, getFeaturedSnapshot, joinWaitlist, occupiesFeaturedSpot, prepareFeaturedCheckout, syncFeaturedQueue } from "@/lib/featured";
import { getSettings } from "@/lib/settings";
import { renewalState, reservesNextFeatured, showsAsFeatured } from "@/lib/subscription";
import { logError } from "@/lib/monitor";
import { fmtDate, fmtMoney } from "@/lib/utils";
import { provinceName } from "@/lib/provinces";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { RenewForm } from "@/components/renew-form";
import { SupportCard } from "@/components/support";

export const metadata: Metadata = { title: "Plan y cobro" };

/** "Pagar": recién acá se cobra. Lleva a Mercado Pago a pagar un mes del plan elegido. */
async function payAction(data: FormData) {
  "use server";
  const { business, user, role, subscription } = await requireBusiness();
  const plan = data.get("plan");
  if (role !== "owner" || !subscription || !isPlan(plan) || !mercadoPagoEnabled()) return;
  if (!renewalState(subscription).canPay) redirect("/negocio/suscripcion");
  // Destacado: primero se asegura el lugar (si los 5 están ocupados, queda en la lista y no se cobra).
  if (plan === "featured" && (await prepareFeaturedCheckout(business.id)) === "waitlisted") redirect("/negocio/suscripcion?destacado=lista");
  const amount = (await getSettings()).prices[plan];
  let url: string;
  try {
    url = await createPaymentLink({ businessId: business.id, plan, amount, payerEmail: user.email });
  } catch (e) {
    await logError("mercadopago", e, { path: `link de pago negocio ${business.id}` });
    redirect("/negocio/suscripcion?mp=error");
  }
  redirect(url);
}

async function joinWaitlistAction() {
  "use server";
  const { business, role } = await requireBusiness();
  if (role !== "owner") return;
  await joinWaitlist(business.id);
  refresh();
}

export default async function SubscriptionPage({ searchParams }: PageProps<"/negocio/suscripcion">) {
  await syncFeaturedQueue();
  const { business, subscription, access, role } = await requireBusiness();
  const { mp, destacado } = await searchParams;
  const now = new Date();
  const [{ prices, support }, history, spots, waitlist] = await Promise.all([
    getSettings(),
    db.select().from(payments).where(eq(payments.businessId, business.id)).orderBy(desc(payments.createdAt)).limit(24),
    getFeaturedSnapshot(now),
    getBusinessWaitlist(business.id, now),
  ]);
  const owner = role === "owner";
  const mpOn = mercadoPagoEnabled();
  const renewal = renewalState(subscription ?? null, now);
  const current = subscription?.plan ?? "basic";
  const featuredNow = showsAsFeatured(subscription ?? null, now);
  const reserved = reservesNextFeatured(subscription ?? null, now);
  const hasOffer = !!waitlist?.offerActive;
  const waitlisted = waitlist?.status === "waiting";
  // ¿Puede pagar Destacado? Si ya tiene el lugar, una oferta de la lista o queda algún cupo.
  const holdsSpot = occupiesFeaturedSpot(subscription ?? null, now) || reserved || hasOffer;
  const featuredFull = !holdsSpot && spots.spotsLeft <= 0;
  const inTrial = subscription?.status === "trialing" && !subscription.currentPeriodEnd;
  const zoneLabel = business.city || provinceName(business.province) || "tu localidad";

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Plan y cobro"
        subtitle={`Cada mes elegís tu plan y lo pagás. No hay cobros automáticos: antes de que venza te avisamos para que renueves. El cupo de Destacado es de ${FEATURED_LIMIT} lugares por localidad (${zoneLabel}).`}
      />

      {mp === "ok" && <Notice tone="ok">¡Gracias! Recibimos tu pago. Apenas Mercado Pago lo confirme (suele tardar unos segundos), se renueva tu plan.</Notice>}
      {mp === "pendiente" && <Notice tone="info">Tu pago quedó pendiente en Mercado Pago. Cuando se acredite, se renueva tu plan solo.</Notice>}
      {mp === "error" && <Notice tone="bad">No se pudo completar el pago. No se te cobró nada: probá de nuevo o con otro medio.</Notice>}
      {destacado === "lista" && (
        <Notice tone="info">
          No quedan lugares en Destacados en {zoneLabel}: los {FEATURED_LIMIT} están ocupados. Te anotamos en la lista de prioridad y no se te cobró nada. Mientras
          tanto podés renovar como Común.
        </Notice>
      )}

      {/* Aviso de vencimiento */}
      {owner && renewal.dueSoon && !inTrial && (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
          <CalendarClock className="mt-0.5 size-5 shrink-0" />
          <p className="text-sm">
            <b className="block text-base">{renewal.expired ? "Tu plan venció" : `Tu plan vence el ${fmtDate(renewal.dueAt)}`}</b>
            {renewal.expired
              ? "Elegí tu plan y pagalo para volver a cargar sellos y aparecer en la app."
              : "Elegí con qué plan seguís el mes que viene y tocá «Pagar». Si no renovás, no se te cobra nada y el plan vence."}
          </p>
        </div>
      )}

      {/* Estado actual */}
      <Card className="space-y-3 p-6">
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Estado</span>
          <Badge tone={access.tone}>{access.label}</Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Tu plan</span>
          <span className="flex items-center gap-1.5 font-medium">
            {current === "featured" && <Crown className="size-4 text-gold" />} {PLANS[current].name}
          </span>
        </div>
        {subscription?.status === "trialing" && subscription.trialEndsAt && (
          <div className="flex items-center justify-between">
            <span className="text-stone-600">La prueba gratis termina</span>
            <span className="font-medium">{fmtDate(subscription.trialEndsAt)}</span>
          </div>
        )}
        {subscription?.currentPeriodEnd && (
          <div className="flex items-center justify-between">
            <span className="text-stone-600">Pagado hasta</span>
            <span className="font-medium">{fmtDate(subscription.currentPeriodEnd)}</span>
          </div>
        )}
        {subscription?.planChangesAt && (
          <p className="rounded-xl bg-stone-50 px-3 py-2 text-sm text-stone-600">
            Ya renovaste: desde el {fmtDate(subscription.planChangesAt)} tu plan es <b>{PLANS[subscription.nextPlan].name}</b>.
          </p>
        )}
        {featuredNow && <p className="text-sm text-emerald-700">Tu negocio aparece en «Destacados del mes», arriba de todo en Explorar.</p>}
        {featuredNow && inTrial && (
          <p className="rounded-xl bg-gold/15 px-3 py-2 text-sm text-brand-900">
            <Crown className="mr-1 inline size-4 align-[-3px] text-gold" />
            Entraste entre los primeros negocios: por el lanzamiento tenés <b>Destacado gratis</b> hasta el {fmtDate(subscription?.trialEndsAt)}. Si
            renovás como Destacado antes de esa fecha, conservás tu lugar.
          </p>
        )}
        {reserved && <p className="text-sm text-emerald-700">Tu lugar en «Destacados del mes» está reservado desde el {fmtDate(subscription?.planChangesAt)}.</p>}
      </Card>

      {waitlisted && (
        <Notice tone="info">
          Estás en la lista de prioridad de Destacados{waitlist?.position ? ` (puesto #${waitlist.position})` : ""}. Te avisamos por mail apenas se
          libere un lugar.
        </Notice>
      )}
      {hasOffer && !featuredNow && !reserved && (
        <Notice tone="ok">
          <b>¡Se liberó un lugar en «Destacados del mes»!</b> Lo guardamos para vos hasta el {fmtDate(waitlist?.offerExpiresAt)}: elegí Destacado y pagá
          para quedártelo.
        </Notice>
      )}

      {/* Renovar: elegir plan y pagar */}
      {owner && (
        <Card className="p-6">
          {!renewal.canPay ? (
            <div>
              <h2 className="font-display text-3xl">Renovar plan</h2>
              <p className="mt-2 text-stone-600">
                {subscription?.status === "suspended"
                  ? "Tu cuenta está suspendida. Escribinos para reactivarla."
                  : `Tu plan está pagado hasta el ${fmtDate(renewal.dueAt)}. Vas a poder elegir el plan del mes que viene y pagarlo desde el ${fmtDate(renewal.opensAt)}; te avisamos.`}
              </p>
            </div>
          ) : (
            <>
              {!mpOn && <Notice tone="info">El pago online todavía no está habilitado. Escribinos para renovar tu plan.</Notice>}
              <div className={mpOn ? "" : "mt-4"}>
                <RenewForm
                  title={inTrial ? "Elegí tu plan" : renewal.expired ? "Renovar plan" : "Renovar plan para el mes que viene"}
                  action={payAction}
                  disabled={!mpOn}
                  initial={subscription?.nextPlan ?? current}
                  plans={PLAN_IDS.map((id) => ({
                    id,
                    name: PLANS[id].name,
                    tagline: PLANS[id].tagline,
                    features: PLANS[id].features,
                    price: fmtMoney(prices[id]),
                    full: id === "featured" && featuredFull,
                    note:
                      id !== "featured"
                        ? undefined
                        : featuredFull
                          ? `Completo en ${zoneLabel} · ${spots.occupied} de ${FEATURED_LIMIT}`
                          : holdsSpot
                            ? `Tu lugar está guardado en ${zoneLabel}`
                            : `Quedan ${spots.spotsLeft} de ${FEATURED_LIMIT} lugares en ${zoneLabel}`,
                  }))}
                />
              </div>
              {featuredFull && !waitlisted && (
                <form action={joinWaitlistAction} className="mt-4 rounded-2xl bg-stone-50 p-4 text-sm">
                  <p className="text-stone-600">Los {FEATURED_LIMIT} lugares de Destacados en {zoneLabel} están ocupados. ¿Querés que te avisemos cuando se libere uno?</p>
                  <SubmitButton variant="secondary" size="sm" className="mt-3" pendingText="Anotando…">
                    Anotarme en la lista de prioridad
                  </SubmitButton>
                </form>
              )}
            </>
          )}
        </Card>
      )}
      {!owner && <p className="text-sm text-stone-500">Solo el dueño del negocio puede renovar el plan.</p>}

      {history.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Pagos</h2>
          <ul className="divide-y divide-stone-100 text-sm">
            {history.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>{fmtDate(p.createdAt)}</span>
                <span className="text-stone-500">
                  {p.provider === "manual" ? "Registrado por administración" : "Mercado Pago"}
                  {p.periodEnd && ` · hasta el ${fmtDate(p.periodEnd)}`}
                </span>
                <span className="font-medium">{fmtMoney(p.amount)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <SupportCard support={support}>¿Dudas con tu plan o querés pagar por transferencia? Escribinos y lo resolvemos.</SupportCard>
    </div>
  );
}
