import type { Metadata } from "next";
import { requireSuperadmin } from "@/lib/auth";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSettings, trialLabel } from "@/lib/settings";
import { getFeaturedSnapshot } from "@/lib/featured";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Card, Notice, PageHeader } from "@/components/ui";
import { saveSettingsAction } from "../actions";

export const metadata: Metadata = { title: "Planes y prueba" };

export default async function AdminSettings() {
  await requireSuperadmin();
  const [{ prices, trialDays, launchPromo, support }, spots] = await Promise.all([getSettings(), getFeaturedSnapshot()]);
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader title="Planes y prueba" subtitle="Lo que paga cada negocio por mes, según su plan." />
      <Card>
        <ActionForm action={saveSettingsAction}>
          <Field label="Plan Común · precio mensual (ARS)" name="basicPrice" hint="Estar en la app con su tarjeta de sellos.">
            <input id="basicPrice" name="basicPrice" type="number" min={0} step="1" defaultValue={prices.basic} className="input" />
          </Field>
          <Field
            label="Plan Destacado · precio mensual (ARS)"
            name="featuredPrice"
            hint="Aparece arriba de todo, en «Destacados del mes», con un cupo máximo de 5 negocios por mes. Los cambios de precio rigen para quienes elijan el plan de ahora en más; los que ya lo tienen mantienen el suyo."
          >
            <input id="featuredPrice" name="featuredPrice" type="number" min={0} step="1" defaultValue={prices.featured} className="input" />
          </Field>
          <Field label="Días de prueba gratis" name="trialDays" hint={`Hoy: ${trialLabel(trialDays)}. Con 30 la landing dice «1 mes gratis». Se aplica a los negocios que se registren de ahora en más.`}>
            <input id="trialDays" name="trialDays" type="number" min={0} max={365} defaultValue={trialDays} className="input" />
          </Field>
          <label className="mb-1 flex items-start gap-3 text-[15px]">
            <input type="checkbox" name="launchPromo" defaultChecked={launchPromo} className="mt-1 size-5 accent-brand-600" />
            <span>
              <b>Promoción de lanzamiento</b>
              <span className="block text-sm text-stone-500">
                Mientras queden lugares en Destacados, cada negocio nuevo entra con el plan Destacado gratis durante su prueba. Quedan{" "}
                <b>
                  {spots.spotsLeft} de {spots.limit}
                </b>{" "}
                lugares.
              </span>
            </span>
          </label>
          <hr className="my-6 border-stone-200" />
          <p className="mb-4 text-sm text-stone-500">
            <b className="text-stone-800">Soporte.</b> Lo ven los negocios y las clientas en la landing, en su panel y en su perfil.
          </p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="WhatsApp" name="supportWhatsapp" hint="Con característica, sin 0 ni 15.">
              <input id="supportWhatsapp" name="supportWhatsapp" inputMode="tel" defaultValue={support.whatsapp} placeholder="264 436-2739" className="input" />
            </Field>
            <Field label="Email" name="supportEmail">
              <input id="supportEmail" name="supportEmail" type="email" defaultValue={support.email} className="input" />
            </Field>
          </div>
          <SubmitButton pendingText="Guardando…">Guardar</SubmitButton>
        </ActionForm>
      </Card>
      {mercadoPagoEnabled() ? (
        <Notice tone="ok">Mercado Pago está conectado: los negocios renuevan su plan pagando mes a mes (sin débito automático).</Notice>
      ) : (
        <Notice tone="warn">
          Mercado Pago no está conectado. Completá <code>MP_ACCESS_TOKEN</code> y <code>MP_WEBHOOK_SECRET</code> en el archivo .env. Mientras tanto, registrá los
          pagos a mano desde la ficha de cada negocio.
        </Notice>
      )}
    </div>
  );
}
