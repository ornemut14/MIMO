import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2, CreditCard, Crown, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { cancelSubscription, createCheckout, mercadoPagoEnabled } from "@/lib/mercadopago";
import { FEATURED_LIMIT, PLANS, PLAN_IDS, isPlan, type PlanId } from "@/lib/plans";
import { getBusinessWaitlist, getFeaturedSnapshot, requestFeaturedPlan, switchToBasicPlan, syncFeaturedQueue } from "@/lib/featured";
import { getSettings } from "@/lib/settings";
import { firstChargeDate, paidMonthRunning, reservesNextFeatured, showsAsFeatured } from "@/lib/subscription";
import { cn, fmtDate, fmtMoney } from "@/lib/utils";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { CancelSubscription } from "@/components/cancel-subscription";

export const metadata: Metadata = { title: "Plan y cobro" };

async function payAction() {
  "use server";
  const { business, user, role, subscription } = await requireBusiness();
  if (role !== "owner" || !subscription) return;
  // Siempre el precio vigente del plan elegido para el próximo cobro.
  const amount = (await getSettings()).prices[subscription.nextPlan];
  const url = await createCheckout(business.id, user.email, amount, PLANS[subscription.nextPlan].name);
  redirect(url);
}

async function choosePlanAction(data: FormData) {
  "use server";
  const { business, role, subscription } = await requireBusiness();
  const plan = data.get("plan");
  if (role !== "owner" || !subscription || !isPlan(plan) || plan === subscription.nextPlan) return;
  if (plan === "featured") {
    // Si hay lugar se activa ya (y reserva el cupo); si los 5 están ocupados, queda en la lista de prioridad.
    await requestFeaturedPlan(business.id);
  } else {
    // El mes ya pagado como Destacado se respeta: pasa a Común desde el próximo cobro.
    await switchToBasicPlan(business.id, { atNextCharge: true });
  }
  refresh();
}

async function cancelAction() {
  "use server";
  const { business, role } = await requireBusiness();
  if (role !== "owner") return;
  await cancelSubscription(business.id);
  refresh();
}

export default async function SubscriptionPage({ searchParams }: PageProps<"/negocio/suscripcion">) {
  await syncFeaturedQueue();
  const { business, subscription, access, role } = await requireBusiness();
  const { mp } = await searchParams;
  const now = new Date();
  const [{ prices }, history, featuredSpots, waitlist] = await Promise.all([
    getSettings(),
    db.select().from(payments).where(eq(payments.businessId, business.id)).orderBy(desc(payments.createdAt)).limit(24),
    getFeaturedSnapshot(now),
    getBusinessWaitlist(business.id, now),
  ]);
  // ¿Hay un mes pagado corriendo? Mientras dure, el plan no cambia: lo elegido rige cuando vence.
  const paidUntil = paidMonthRunning(subscription ?? null, now) ? subscription?.currentPeriodEnd : null;
  const current: PlanId | null = paidUntil ? (subscription?.plan ?? "basic") : null;
  const next: PlanId = subscription?.nextPlan ?? "basic";
  const amount = prices[next];
  const owner = role === "owner";
  const mpOn = mercadoPagoEnabled();
  const autoDebit = subscription?.status === "active" && !!subscription.providerRef;
  const nextCharge = subscription ? firstChargeDate(subscription) : null;
  const featuredNow = showsAsFeatured(subscription ?? null);
  const reserved = reservesNextFeatured(subscription ?? null, now);
  const featuredFull = featuredSpots.spotsLeft <= 0 && !reserved;
  const hasOffer = !!waitlist?.offerActive;
  const waitlisted = waitlist?.status === "waiting";

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Plan y cobro"
        subtitle={`Cada mes pagás un plan y rige hasta que vence. Antes del próximo cobro elegís si renovás como Común o como Destacado (solo ${FEATURED_LIMIT} lugares por mes).`}
      />
      {paidUntil && (
        <Notice tone="info">
          Tu mes como <b>{PLANS[current ?? "basic"].name}</b> está pagado hasta el <b>{fmtDate(paidUntil)}</b> y no se puede cambiar antes. Lo que
          elijas ahora se aplica recién cuando vence, con el próximo cobro.
        </Notice>
      )}
      {mp === "volver" && (
        <Notice tone="ok">¡Listo! Apenas Mercado Pago lo confirme (suele tardar unos segundos), tu débito automático queda activo.</Notice>
      )}

      {waitlisted && (
        <Notice tone="info">
          <b>No quedan exclusivos por este mes:</b> los {FEATURED_LIMIT} lugares del plan Destacado ya están ocupados. Quedaste en la lista de
          prioridad para el mes siguiente{waitlist?.position ? ` (puesto #${waitlist.position})` : ""}. Te avisamos por mail apenas se libere uno
          para que puedas abonar y acceder.
        </Notice>
      )}
      {hasOffer && current !== "featured" && (
        <Notice tone="ok">
          <b>¡Se liberó un lugar en «Destacados del mes»!</b> Tenés hasta el {fmtDate(waitlist?.offerExpiresAt)} para activar el plan Destacado y
          abonar. Si no lo usás a tiempo, el lugar pasa al siguiente de la lista.
        </Notice>
      )}

      {/* Planes */}
      <div className="grid gap-4 sm:grid-cols-2">
        {PLAN_IDS.map((id) => {
          const plan = PLANS[id];
          const mine = id === next;
          const thisMonth = id === current;
          const featured = id === "featured";
          return (
            <div
              key={id}
              className={cn(
                "relative flex flex-col rounded-3xl p-6 ring-1",
                featured ? "grain overflow-hidden bg-gradient-to-br from-brand-800 to-brand-900 text-cream ring-brand-900" : "bg-white ring-stone-200",
                mine && "ring-2 ring-brand-500",
              )}
            >
              <div className="flex items-center justify-between">
                <p className={cn("flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.15em]", featured ? "text-gold" : "text-brand-700")}>
                  {featured && <Crown className="size-4" />} {plan.name}
                </p>
                <span className="flex flex-wrap justify-end gap-1.5">
                  {thisMonth && <Badge tone="ok">Este mes</Badge>}
                  {mine && <Badge tone={featured ? "muted" : "info"}>{paidUntil || autoDebit ? "Próximo cobro" : "Elegido"}</Badge>}
                </span>
              </div>
              <p className="mt-3 font-display text-5xl">
                {fmtMoney(prices[id])}
                <span className={cn("font-sans text-base", featured ? "text-cream/60" : "text-stone-500")}> / mes</span>
              </p>
              <p className={cn("mt-1 text-sm", featured ? "text-cream/70" : "text-stone-500")}>{plan.tagline}</p>
              {featured && (
                <p
                  className={cn(
                    "mt-3 inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
                    featuredFull ? "bg-red-400/20 text-red-100" : "bg-gold/20 text-gold",
                  )}
                >
                  Cupo: {featuredSpots.occupied} de {featuredSpots.limit} ocupados o reservados{featuredFull ? " · completo" : ""}
                </p>
              )}
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", featured ? "text-gold" : "text-brand-600")} /> {f}
                  </li>
                ))}
              </ul>
              {owner && !mine && (waitlisted && featured ? (
                <div className="mt-6 rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold text-cream">
                  En lista de prioridad{waitlist?.position ? ` · puesto #${waitlist.position}` : ""}
                </div>
              ) : (
                <form action={choosePlanAction} className="mt-6">
                  <input type="hidden" name="plan" value={id} />
                  <SubmitButton
                    className={cn("w-full", featured && "bg-gold text-brand-900 hover:bg-brand-200")}
                    variant={featured ? "primary" : "secondary"}
                    pendingText={featured ? (featuredFull && !hasOffer ? "Anotando…" : paidUntil ? "Reservando…" : "Activando…") : "Cambiando…"}
                  >
                    {featured
                      ? featuredFull && !hasOffer
                        ? "Anotarme en lista de prioridad"
                        : paidUntil
                          ? "Renovar como Destacado"
                          : hasOffer
                            ? "Activar mi lugar exclusivo"
                            : "Quiero ser Destacado"
                      : paidUntil
                        ? "Renovar como Común"
                        : "Elegir plan Común"}
                  </SubmitButton>
                  {featured && paidUntil && !(featuredFull && !hasOffer) && (
                    <p className="mt-2 text-center text-xs leading-relaxed text-cream/70">
                      Te reservamos el lugar y sos Destacado desde el {fmtDate(paidUntil)}, cuando se acredite el pago.
                    </p>
                  )}
                  {featured && featuredFull && !hasOffer && (
                    <p className="mt-2 text-center text-xs leading-relaxed text-cream/70">
                      No quedan exclusivos por este mes. Quedás en la lista de prioridad para el mes siguiente.
                    </p>
                  )}
                  {featured && hasOffer && (
                    <p className="mt-2 text-center text-xs text-cream/70">Lugar guardado hasta el {fmtDate(waitlist?.offerExpiresAt)}.</p>
                  )}
                  {!featured && paidUntil && (
                    <p className="mt-2 text-center text-xs text-stone-500">Se aplica cuando vence tu mes, el {fmtDate(paidUntil)}.</p>
                  )}
                </form>
              ))}
            </div>
          );
        })}
      </div>

      {featuredNow && (
        <Notice tone="ok">
          Tu negocio aparece en «Destacados del mes», arriba de todo en Explorar, hasta el {fmtDate(subscription?.currentPeriodEnd)}
          {next === "featured" ? " y sigue después si se renueva el pago." : ". Elegiste el plan Común para el próximo mes: ahí se libera tu lugar."}
        </Notice>
      )}
      {reserved && (
        <Notice tone="ok">
          Elegiste Destacado para el próximo mes: tu lugar en «Destacados del mes» está reservado y vas a aparecer desde el {fmtDate(paidUntil)},
          cuando se acredite el pago.
        </Notice>
      )}
      {!featuredNow && subscription?.plan === "featured" && (
        <Notice tone="info">
          {hasOffer
            ? `Guardamos tu lugar en «Destacados del mes» hasta el ${fmtDate(waitlist?.offerExpiresAt)}. Activá el débito automático para que aparezca.`
            : "Tu lugar en «Destacados del mes» está reservado. Vas a aparecer apenas se acredite tu primer pago."}
        </Notice>
      )}

      {/* Estado y cobro */}
      <Card className="space-y-3 p-6">
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Estado</span>
          <Badge tone={access.tone}>{autoDebit ? "Débito automático activo" : access.label}</Badge>
        </div>
        {subscription?.status === "trialing" && (
          <div className="flex items-center justify-between">
            <span className="text-stone-600">La prueba gratis termina</span>
            <span className="font-medium">{fmtDate(subscription.trialEndsAt)}</span>
          </div>
        )}
        {subscription?.currentPeriodEnd && subscription.status !== "trialing" && (
          <div className="flex items-center justify-between">
            <span className="text-stone-600">{autoDebit ? "Próximo cobro" : "Podés usarlo hasta"}</span>
            <span className="font-medium">{fmtDate(subscription.currentPeriodEnd)}</span>
          </div>
        )}

        {!owner ? (
          <p className="pt-2 text-sm text-stone-500">Solo el dueño del negocio puede gestionar el plan y el cobro.</p>
        ) : autoDebit ? (
          <div className="space-y-4 pt-2">
            <p className="flex gap-2.5 text-sm text-stone-600">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
              Mercado Pago cobra {fmtMoney(amount)} automáticamente cada mes con la tarjeta que cargaste. Si cancelás o desvinculás la tarjeta desde Mercado Pago, no
              se cobra más.
            </p>
            <CancelSubscription action={cancelAction} until={fmtDate(subscription!.currentPeriodEnd)} />
          </div>
        ) : mpOn ? (
          <form action={payAction} className="space-y-3 pt-2">
            {subscription?.status === "past_due" && (
              <Notice tone="bad">No pudimos cobrar con tu tarjeta. Volvé a cargarla (podés usar otra) para no cortar el servicio.</Notice>
            )}
            <SubmitButton size="lg" className="w-full" pendingText="Abriendo Mercado Pago…">
              <CreditCard className="size-5" /> {subscription?.status === "canceled" ? "Reactivar débito automático" : "Cargar tarjeta y activar"} ·{" "}
              {PLANS[next].name} {fmtMoney(amount)}
            </SubmitButton>
            <p className="text-center text-xs leading-relaxed text-stone-500">
              Suscripción mensual con Mercado Pago y prueba gratis.
              <br />
              {nextCharge ? (
                <>
                  <b className="text-stone-700">Hoy no se cobra nada:</b> el primer cobro es el {fmtDate(nextCharge)}.
                </>
              ) : (
                <>El primer cobro se hace al activarlo.</>
              )}{" "}
              Cancelás cuando quieras.
            </p>
          </form>
        ) : (
          <Notice tone="info">El pago online todavía no está habilitado. Escribinos para activar tu suscripción.</Notice>
        )}
      </Card>

      {history.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Pagos</h2>
          <ul className="divide-y divide-stone-100 text-sm">
            {history.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <span>{fmtDate(p.createdAt)}</span>
                <span className="text-stone-500">{p.provider === "manual" ? "Registrado por administración" : "Mercado Pago"}</span>
                <span className="font-medium">{fmtMoney(p.amount)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
