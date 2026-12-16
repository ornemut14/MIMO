import type { Metadata } from "next";
import { requireSuperadmin } from "@/lib/auth";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSettings } from "@/lib/settings";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Card, Notice, PageHeader } from "@/components/ui";
import { saveSettingsAction } from "../actions";

export const metadata: Metadata = { title: "Precio y prueba" };

export default async function AdminSettings() {
  await requireSuperadmin();
  const { price, trialDays } = await getSettings();
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader title="Precio y prueba" subtitle="La suscripción única que paga cada negocio." />
      <Card>
        <ActionForm action={saveSettingsAction}>
          <Field label="Precio mensual (ARS)" name="price">
            <input id="price" name="price" type="number" min={0} step="1" defaultValue={price} className="input" />
          </Field>
          <Field label="Días de prueba gratis" name="trialDays" hint="Se aplica a los negocios que se registren de ahora en más.">
            <input id="trialDays" name="trialDays" type="number" min={0} max={365} defaultValue={trialDays} className="input" />
          </Field>
          <SubmitButton pendingText="Guardando…">Guardar</SubmitButton>
        </ActionForm>
      </Card>
      {mercadoPagoEnabled() ? (
        <Notice tone="ok">Mercado Pago está conectado: los negocios pueden pagar con débito automático.</Notice>
      ) : (
        <Notice tone="warn">
          Mercado Pago no está conectado. Completá <code>MP_ACCESS_TOKEN</code> y <code>MP_WEBHOOK_SECRET</code> en el archivo .env. Mientras tanto, registrá los
          pagos a mano desde la ficha de cada negocio.
        </Notice>
      )}
    </div>
  );
}
