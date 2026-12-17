"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Smartphone, X } from "lucide-react";
import { removePushSubscriptionAction, savePushSubscriptionAction } from "@/app/billetera/actions";
import { buttonClass } from "./ui";
import { cn } from "@/lib/utils";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on" | "no-server";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** En desarrollo el service worker no guarda caché (para no ver código viejo). */
const SW_URL = process.env.NODE_ENV === "production" ? "/sw.js" : "/sw.js?dev=1";

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  await navigator.serviceWorker.register(SW_URL, { scope: "/", updateViaCache: "none" });
  return navigator.serviceWorker.ready;
}

const DISMISS_KEY = "mimo-push-banner-oculto";
const dismissListeners = new Set<() => void>();
function subscribeDismiss(cb: () => void) {
  dismissListeners.add(cb);
  return () => dismissListeners.delete(cb);
}

/**
 * Activar o desactivar los avisos en este dispositivo.
 * `banner`: versión para el inicio de la billetera; solo aparece si todavía no los activó, y se puede cerrar.
 */
export function PushToggle({ publicKey, compact, banner }: { publicKey: string; compact?: boolean; banner?: boolean }) {
  const [state, setState] = useState<State>("loading");
  // Si la cerró antes, no se vuelve a mostrar (se guarda en este dispositivo).
  const dismissed = useSyncExternalStore(subscribeDismiss, () => localStorage.getItem(DISMISS_KEY) === "1", () => true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!publicKey) return setState("no-server");
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
        return setState(ios && !standalone ? "ios-install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, [publicKey]);

  const enable = async () => {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState(permission === "denied" ? "denied" : "off");
      const reg = await registration();
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }));
      const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const r = await savePushSubscriptionAction({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth });
      if (!r.ok) throw new Error(r.error);
      setState("on");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron activar los avisos.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  };

  if (banner) {
    if (dismissed || (state !== "off" && state !== "ios-install")) return null;
    const close = () => {
      localStorage.setItem(DISMISS_KEY, "1");
      dismissListeners.forEach((l) => l());
    };
    return (
      <div className="relative mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 pr-10 ring-1 ring-stone-200">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <Bell className="size-5" />
        </span>
        <span className="flex-1 text-sm">
          <b className="block">Activá los avisos</b>
          {state === "ios-install"
            ? "Instalá la app (Compartir → «Agregar a inicio») para recibir avisos de tus sellos y premios."
            : "Te avisamos cuando sumás sellos, cuando ganás un premio y cuando te toca volver."}
        </span>
        {state === "off" && (
          <button type="button" disabled={busy} onClick={enable} className={buttonClass({ size: "sm" })}>
            {busy ? "…" : "Activar"}
          </button>
        )}
        <button type="button" onClick={close} aria-label="Cerrar" className="absolute top-2 right-2 rounded-full p-1.5 text-stone-400 hover:bg-stone-100">
          <X className="size-4" />
        </button>
        {error && <p className="absolute -bottom-6 left-0 text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  if (state === "loading") return <div className="h-11" />;
  if (state === "no-server") return <p className="text-sm text-stone-500">Los avisos todavía no están disponibles.</p>;
  if (state === "unsupported") return <p className="text-sm text-stone-500">Este navegador no permite avisos. Probá desde Chrome en Android o instalando la app.</p>;
  if (state === "ios-install")
    return (
      <p className="flex items-start gap-2 text-sm text-stone-600">
        <Smartphone className="mt-0.5 size-4 shrink-0 text-brand-600" />
        En iPhone, primero instalá la app: tocá Compartir → «Agregar a inicio». Después abrila desde el ícono y activá los avisos.
      </p>
    );
  if (state === "denied")
    return (
      <p className="flex items-start gap-2 text-sm text-stone-600">
        <BellOff className="mt-0.5 size-4 shrink-0 text-stone-400" />
        Bloqueaste los avisos para esta app. Para activarlos, habilitá las notificaciones en los ajustes del navegador.
      </p>
    );

  return (
    <div>
      {state === "on" ? (
        <div className={cn("flex items-center gap-3", compact && "justify-between")}>
          <span className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <Bell className="size-4" /> Avisos activados en este dispositivo
          </span>
          <button type="button" disabled={busy} onClick={disable} className={buttonClass({ variant: "ghost", size: "sm" }, "text-stone-500")}>
            Desactivar
          </button>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={enable} className={buttonClass({ variant: compact ? "secondary" : "primary" }, compact ? "" : "w-full")}>
          <Bell className="size-4" /> {busy ? "Activando…" : "Activar avisos"}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
