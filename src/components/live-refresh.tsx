"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

/** Escucha /api/stream y refresca la pantalla cuando el negocio carga sellos o entrega un premio. */
export function LiveRefresh() {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let es: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout>;
    const connect = () => {
      es = new EventSource("/api/stream");
      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as { type: string; message?: string };
          if (data.type === "card-updated") {
            router.refresh();
            if (data.message) {
              setToast(data.message);
              clearTimeout(timer);
              timer = setTimeout(() => setToast(null), 5000);
              navigator.vibrate?.(60);
            }
          }
        } catch {}
      };
    };
    connect();
    // Al volver a la app (por ejemplo, desde otra pestaña), traer lo último.
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      es?.close();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  if (!toast) return null;
  return (
    <div className="animate-pop fixed inset-x-4 top-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3.5 text-white shadow-2xl pt-safe">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-brand-900">
        <Sparkles className="size-5" />
      </span>
      <p className="text-[15px] font-medium">{toast}</p>
    </div>
  );
}
