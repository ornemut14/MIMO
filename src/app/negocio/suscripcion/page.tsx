import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2, CreditCard, Crown, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { cancelSubscription, changeAmount, createCheckout, mercadoPagoEnabled } from "@/lib/mercadopago";
import { PLANS, PLAN_IDS, isPlan, type PlanId } from "@/lib/plans";
import { getSettings } from "@/lib/settings";
import { firstChargeDate, showsAsFeatured } from "@/lib/subscription";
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
  const { role, subscription } = await requireBusiness();
  const plan = data.get("plan");
  if (role !== "owner" || !subscription || !isPlan(plan) || plan === subscription.nextPlan) return;
  const amount = (await getSettings()).prices[plan];
  // Se elige el plan del PRÓXIMO cobro: el mes ya pagado sigue con su plan hasta que vence.
  if (subscription.status === "active" && subscription.providerRef && mercadoPagoEnabled()) {
    await changeAmount(subscription.providerRef, amount, PLANS[plan].name);
  }
  await db.update(subscriptions).set({ nextPlan: plan, amount: String(amount), updatedAt: new Date() }).where(eq(subscriptions.id, subscription.id));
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
  const { business, subscription, access, role } = await requireBusiness();
  const { mp } = await searchParams;
  const [{ prices }, history] = await Promise.all([
    getSettings(),
    db.select().from(payments).where(eq(payments.businessId, business.id)).orderBy(desc(payments.createdAt)).limit(24),
  ]);
  const now = new Date();
  // ¿Hay un mes pagado corriendo? (la prueba gratis no cuenta)
  const paidUntil = history.find((p) => p.status === "approved" && p.periodEnd && p.periodEnd > now) ? subscription?.currentPeriodEnd : null;
  const current: PlanId | null = paidUntil ? (subscription?.plan ?? "basic") : null;
  const next: PlanId = subscription?.nextPlan ?? "basic";
  const amount = prices[next];
  const owner = role === "owner";
  const mpOn = mercadoPagoEnabled();
  const autoDebit = subscription?.status === "active" && !!subscription.providerRef;
  const nextCharge = subscription ? firstChargeDate(subscription) : null;
  const featuredNow = showsAsFeatured(subscription ?? null);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Plan y cobro"
        subtitle="Cada mes pagás un plan y rige hasta que vence. Antes del próximo cobro elegís si renovás como Común o como Destacado."
      />
      {mp === "volver" && (
        <Notice tone="ok">¡Listo! Apenas Mercado Pago lo confirme (suele tardar unos segundos), tu débito automático queda activo.</Notice>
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
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", featured ? "text-gold" : "text-brand-600")} /> {f}
                  </li>
                ))}
              </ul>
              {owner && !mine && (
                <form action={choosePlanAction} className="mt-6">
                  <input type="hidden" name="plan" value={id} />
                  <SubmitButton
                    className={cn("w-full", featured && "bg-gold text-brand-900 hover:bg-brand-200")}
                    variant={featured ? "primary" : "secondary"}
                    pendingText="Cambiando…"
                  >
                    {featured ? "Quiero ser Destacado" : "Elegir plan Común"}
                  </SubmitButton>
                  {(paidUntil || autoDebit) && (
                    <p className={cn("mt-2 text-center text-xs", featured ? "text-cream/60" : "text-stone-500")}>
                      Rige desde el próximo cobro{subscription?.currentPeriodEnd ? ` (${fmtDate(subscription.currentPeriodEnd)})` : ""}.
                    </p>
                  )}
                </form>
              )}
            </div>
          );
        })}
      </div>

      {featuredNow && (
        <Notice tone="ok">
          Tu negocio aparece en «Destacados de la semana», arriba de todo en Explorar, hasta el {fmtDate(subscription?.currentPeriodEnd)}
          {next === "featured" ? " y sigue después si se renueva el pago." : ". Elegiste el plan Común para el próximo mes."}
        </Notice>
      )}
      {!featuredNow && next === "featured" && (
        <Notice tone="info">Vas a aparecer en «Destacados de la semana» desde que se acredite tu próximo pago como Destacado.</Notice>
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
              Pagás de forma segura con Mercado Pago y se cobra solo cada mes, como Netflix.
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
