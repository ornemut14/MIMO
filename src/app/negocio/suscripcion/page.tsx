import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { cancelSubscription, createCheckout, mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSettings } from "@/lib/settings";
import { firstChargeDate } from "@/lib/subscription";
import { fmtDate, fmtMoney } from "@/lib/utils";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { CancelSubscription } from "@/components/cancel-subscription";

export const metadata: Metadata = { title: "Suscripción" };

/** Lo que paga este negocio: su precio fijo (ej. de lanzamiento) o, si no tiene, el vigente. */
async function monthlyAmount(subAmount: string | null | undefined) {
  if (subAmount) return Number(subAmount);
  return (await getSettings()).price;
}

async function payAction() {
  "use server";
  const { business, user, role, subscription } = await requireBusiness();
  if (role !== "owner" || !subscription) return;
  const url = await createCheckout(business.id, user.email, await monthlyAmount(subscription.amount));
  redirect(url);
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
  const [settings, history] = await Promise.all([
    getSettings(),
    db.select().from(payments).where(eq(payments.businessId, business.id)).orderBy(desc(payments.createdAt)).limit(24),
  ]);
  const amount = subscription?.amount ? Number(subscription.amount) : settings.price;
  const belowRegular = amount < settings.regularPrice;
  const mpOn = mercadoPagoEnabled();
  const autoDebit = subscription?.status === "active" && !!subscription.providerRef;
  const nextCharge = subscription ? firstChargeDate(subscription) : null;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Suscripción" />
      {mp === "volver" && (
        <Notice tone="ok">¡Listo! Apenas Mercado Pago lo confirme (suele tardar unos segundos), tu débito automático queda activo.</Notice>
      )}

      <Card className="overflow-hidden p-0">
        <div className="bg-gradient-to-br from-brand-800 to-brand-900 p-6 text-cream">
          <p className="text-sm text-cream/70">{belowRegular ? "Precio de lanzamiento" : "Plan único"}</p>
          <p className="mt-1 font-display text-5xl">
            {fmtMoney(amount)}
            <span className="font-sans text-base text-cream/70"> / mes</span>
          </p>
          {belowRegular && (
            <p className="mt-1 text-sm text-cream/70">
              <s>{fmtMoney(settings.regularPrice)}</s> · lo mantenés mientras sigas suscripto
            </p>
          )}
          <ul className="mt-4 grid gap-1.5 text-sm text-cream/85 sm:grid-cols-2">
            {["Tarjetas de sellos ilimitadas", "Clientes ilimitados", "Escáner QR y equipo", "Tu logo y tus colores"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-gold" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 p-6">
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

          {role !== "owner" ? (
            <p className="pt-2 text-sm text-stone-500">Solo el dueño del negocio puede gestionar la suscripción.</p>
          ) : autoDebit ? (
            <div className="space-y-4 pt-2">
              <p className="flex gap-2.5 text-sm text-stone-600">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
                Mercado Pago cobra {fmtMoney(amount)} automáticamente cada mes con la tarjeta que cargaste. Si cancelás o desvinculás la tarjeta desde Mercado
                Pago, no se cobra más.
              </p>
              <CancelSubscription action={cancelAction} until={fmtDate(subscription!.currentPeriodEnd)} />
            </div>
          ) : mpOn ? (
            <form action={payAction} className="space-y-3 pt-2">
              {subscription?.status === "past_due" && (
                <Notice tone="bad">No pudimos cobrar con tu tarjeta. Volvé a cargarla (podés usar otra) para no cortar el servicio.</Notice>
              )}
              <SubmitButton size="lg" className="w-full" pendingText="Abriendo Mercado Pago…">
                <CreditCard className="size-5" /> {subscription?.status === "canceled" ? "Reactivar débito automático" : "Cargar tarjeta y activar"}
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
        </div>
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
