"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export function CopyButton({ text, label = "Copiar link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-semibold ring-1 ring-stone-300 hover:bg-stone-50"
    >
      {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
      {copied ? "¡Copiado!" : label}
    </button>
  );
}

export function ShareButton({ url, title }: { url: string; title: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (navigator.share) navigator.share({ title, url }).catch(() => {});
        else window.open(`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`, "_blank");
      }}
      className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-3.5 text-sm font-semibold text-cream"
    >
      <Share2 className="size-4" /> Compartir
    </button>
  );
}
