import type { Metadata } from "next";
import { Sun } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { qrPng, qrSvg } from "@/lib/qr";
import { clientQrUrl } from "@/lib/config";
import { formatQrCode } from "@/lib/utils";
import { QrDownloadLinks } from "@/components/qr-download";

export const metadata: Metadata = { title: "Mi QR" };

export default async function MyQrPage() {
  const user = await requireUser("/billetera/qr");
  const url = clientQrUrl(user.qrCode);
  const [svg, png] = await Promise.all([qrSvg(url), qrPng(url)]);
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center pt-2 text-center">
      <h1 className="font-display text-4xl">Mi QR</h1>
      <p className="mt-2 text-stone-500">Mostralo en el negocio y te cargan los sellos al instante.</p>

      <div className="mt-8 w-full rounded-[2rem] bg-white p-6 shadow-xl shadow-brand-900/10 ring-1 ring-stone-200">
        <div className="qr mx-auto aspect-square w-full max-w-72" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-4 text-lg font-semibold">{user.name}</p>
        <p className="mt-1 font-mono text-xl tracking-[0.2em] text-brand-700">{formatQrCode(user.qrCode)}</p>
        <p className="mt-1 text-xs text-stone-400">Si no pueden escanearlo, dictá este código.</p>
      </div>

      <p className="mt-6 flex items-center gap-2 text-sm text-stone-500">
        <Sun className="size-4" /> Subí el brillo de la pantalla para que lo lean más rápido.
      </p>

      <QrDownloadLinks svg={svg} png={png} filename={`qr-${user.qrCode}`} className="mt-4 justify-center" />
    </div>
  );
}
