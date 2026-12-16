"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, RefreshCw, Share, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Estado compartido del aviso de instalación (Android/Chrome lo da una sola vez).
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Registra el service worker y avisa cuando hay una versión nueva. Va una vez en el layout. */
export function PwaRegister() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred = e as InstallEvent;
      emit();
    };
    const onInstalled = () => {
      deferred = null;
      emit();
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const sw = reg.installing;
          sw?.addEventListener("statechange", () => {
            if (sw.state === "installed" && navigator.serviceWorker.controller) setWaiting(sw);
          });
        });
      });
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!reloaded) {
          reloaded = true;
          window.location.reload();
        }
      });
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!waiting) return null;
  return (
    <div className="fixed inset-x-3 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink p-3 pl-4 text-sm text-cream shadow-2xl sm:bottom-6">
      <RefreshCw className="size-4 shrink-0" />
      <span className="flex-1">Hay una versión nueva disponible.</span>
      <button
        onClick={() => waiting.postMessage("SKIP_WAITING")}
        className="rounded-xl bg-white px-3 py-1.5 font-semibold text-ink"
      >
        Actualizar
      </button>
    </div>
  );
}

function useInstallState() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      return `${standalone ? 1 : 0}${ios ? 1 : 0}${deferred ? 1 : 0}`;
    },
    () => "100",
  );
}

/** Botón "Instalar app": en Android abre el instalador; en iPhone muestra cómo hacerlo. */
export function InstallButton({ className }: { className?: string }) {
  const state = useInstallState();
  const [showIos, setShowIos] = useState(false);
  const [standalone, ios, canPrompt] = state.split("").map((c) => c === "1");
  if (standalone || (!ios && !canPrompt)) return null;

  return (
    <>
      <button
        onClick={async () => {
          if (deferred) {
            await deferred.prompt();
            deferred = null;
            emit();
          } else setShowIos(true);
        }}
        className={
          className ??
          "flex w-full items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-left text-sm text-brand-800"
        }
      >
        <Download className="size-5 shrink-0" />
        <span>
          <b className="block">Instalá la app en tu celular</b>
          Abrila desde el ícono, como cualquier app.
        </span>
      </button>
      {showIos && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 p-3 sm:items-center sm:justify-center" onClick={() => setShowIos(false)}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 pb-safe" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl">Instalar en iPhone</h3>
              <button onClick={() => setShowIos(false)} aria-label="Cerrar" className="rounded-full p-1 hover:bg-stone-100">
                <X className="size-5" />
              </button>
            </div>
            <ol className="space-y-3 text-[15px] text-stone-700">
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">1</span>
                <span>
                  Abrí esta página en <b>Safari</b> y tocá <Share className="inline size-4 align-text-bottom" /> <b>Compartir</b>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">2</span>
                <span>
                  Elegí <b>Agregar a pantalla de inicio</b>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">3</span>
                <span>Listo: la app aparece con su ícono en tu celular.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
