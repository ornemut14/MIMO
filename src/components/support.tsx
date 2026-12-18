import { LifeBuoy, Mail, MessageCircle } from "lucide-react";
import type { SupportContact } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Links de soporte (WhatsApp y mail). No muestra nada si el admin no los cargó. */
export function SupportLinks({ support, className, linkClassName }: { support: SupportContact; className?: string; linkClassName?: string }) {
  if (!support.whatsappUrl && !support.emailUrl) return null;
  return (
    <span className={cn("flex flex-wrap items-center gap-x-5 gap-y-2", className)}>
      {support.whatsappUrl && (
        <a href={support.whatsappUrl} target="_blank" rel="noreferrer" className={cn("inline-flex items-center gap-1.5", linkClassName)}>
          <MessageCircle className="size-4" /> {support.whatsapp}
        </a>
      )}
      {support.emailUrl && (
        <a href={support.emailUrl} className={cn("inline-flex min-w-0 items-center gap-1.5 break-all", linkClassName)}>
          <Mail className="size-4 shrink-0" /> {support.email}
        </a>
      )}
    </span>
  );
}

/** Tarjeta «¿Necesitás ayuda?» para el panel del negocio y el perfil. */
export function SupportCard({ support, title = "¿Necesitás ayuda?", children }: { support: SupportContact; title?: string; children?: React.ReactNode }) {
  if (!support.whatsappUrl && !support.emailUrl) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
      <LifeBuoy className="mt-0.5 size-5 shrink-0 text-brand-600" />
      <div className="min-w-0 text-sm">
        <b className="block text-base">{title}</b>
        <p className="mt-0.5 text-stone-500">{children ?? "Escribinos y te ayudamos."}</p>
        <SupportLinks support={support} className="mt-2" linkClassName="font-semibold text-brand-700 hover:underline" />
      </div>
    </div>
  );
}
