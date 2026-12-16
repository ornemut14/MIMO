import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { createCheckout, mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSettings } from "@/lib/settings";
import { fmtDate, fmtMoney } from "@/lib/utils";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Suscripción" };

async function payAction() {
  "use server";
  const { business, user, role } = await requireBusiness();
  if (role !== "owner") return;
  const { price } = await getSettings();
  const url = await createCheckout(business.id, user.email, price);
  redirect(url);
}

export default async function SubscriptionPage({ searchParams }: PageProps<"/negocio/suscripcion">) {
  const { business, subscription, access, role } = await requireBusiness();
  const { mp } = await searchParams;
  const [{ price }, history] = await Promise.all([
    getSettings(),
    db.select().from(payments).where(eq(payments.businessId, business.id)).orderBy(desc(payments.createdAt)).limit(24),
  ]);
  const mpOn = mercadoPagoEnabled();
  const paying = subscription?.status === "active" && !!subscription.providerRef;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Suscripción" />
      {mp === "volver" && (
        <Notice tone="ok">Gracias. Apenas Mercado Pago confirme el pago, tu suscripción queda activa (suele tardar unos segundos).</Notice>
      )}

      <Card className="overflow-hidden p-0">
        <div className="bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white">
          <p className="text-sm text-white/70">Plan único</p>
          <p className="mt-1 font-display text-5xl">
            {fmtMoney(price)}
            <span className="font-sans text-base text-white/70"> / mes</span>
          </p>
          <ul className="mt-4 grid gap-1.5 text-sm text-white/85 sm:grid-cols-2">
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
            <Badge tone={access.tone}>{access.label}</Badge>
          </div>
          {subscription?.status === "trialing" && (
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

          {role !== "owner" ? (
            <p className="pt-2 text-sm text-stone-500">Solo el dueño del negocio puede gestionar la suscripción.</p>
          ) : paying ? (
            <p className="pt-2 text-sm text-stone-500">El cobro es automático todos los meses por Mercado Pago. Podés cancelarlo desde tu cuenta de Mercado Pago.</p>
          ) : mpOn ? (
            <form action={payAction} className="pt-2">
              <SubmitButton size="lg" className="w-full bg-[#009ee3] hover:bg-[#0089c7]" pendingText="Abriendo Mercado Pago…">
                Activar con Mercado Pago
              </SubmitButton>
              <p className="mt-2 text-center text-xs text-stone-500">
                Débito automático mensual. {subscription?.status === "trialing" && access.active ? "Si activás ahora, no perdés los días de prueba que te quedan." : ""}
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
