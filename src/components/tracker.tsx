"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Avisa al servidor cada vez que se abre una página (para las estadísticas del admin). */
export function Tracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || process.env.NODE_ENV !== "production") return;
    const data = JSON.stringify({ path: pathname, ref: document.referrer });
    if (!navigator.sendBeacon?.("/api/track", new Blob([data], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  }, [pathname]);
  return null;
}
