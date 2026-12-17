import type { Metadata } from "next";
import { requireSuperadmin } from "@/lib/auth";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSettings } from "@/lib/settings";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Card, Notice, PageHeader } from "@/components/ui";
import { saveSettingsAction } from "../actions";

export const metadata: Metadata = { title: "Planes y prueba" };

export default async function AdminSettings() {
  await requireSuperadmin();
  const { prices, trialDays } = await getSettings();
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
          <Field label="Días de prueba gratis" name="trialDays" hint="Se aplica a los negocios que se registren de ahora en más.">
            <input id="trialDays" name="trialDays" type="number" min={0} max={365} defaultValue={trialDays} className="input" />
          </Field>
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
