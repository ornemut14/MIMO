import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { QrScannerView } from "@/components/qr-scanner";
import { ActionForm, SubmitButton } from "@/components/form";
import { findClientAction } from "../actions";

export const metadata: Metadata = { title: "Escanear cliente" };

export default async function ScanPage() {
  await requireBusiness({ needsActive: true });
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-center font-display text-4xl">Escanear cliente</h1>
      <p className="mt-1 mb-6 text-center text-stone-500">Apuntá la cámara al QR de la app del cliente.</p>
      <QrScannerView />

      <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-stone-400">
        <span className="h-px flex-1 bg-stone-200" /> o buscalo <span className="h-px flex-1 bg-stone-200" />
      </div>
      <ActionForm action={findClientAction}>
        <div className="flex gap-2">
        <input
          name="q"
          placeholder="Código, email o celular"
          autoCapitalize="characters"
          autoComplete="off"
          className="input h-12 flex-1"
          aria-label="Código, email o celular del cliente"
        />
        <SubmitButton className="h-12">Buscar</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
