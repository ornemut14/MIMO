"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CameraOff, Loader2 } from "lucide-react";
import { normalizeQrCode } from "@/lib/utils";

/** Cámara que lee el QR del cliente y abre su ficha. */
export function QrScannerView() {
  const video = useRef<HTMLVideoElement>(null);
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "ready" | "found" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let scanner: import("qr-scanner").default | null = null;
    let done = false;
    (async () => {
      try {
        const QrScanner = (await import("qr-scanner")).default;
        if (!video.current) return;
        scanner = new QrScanner(
          video.current,
          (result) => {
            if (done) return;
            const code = normalizeQrCode(result.data);
            if (code.length < 6) return;
            done = true;
            setStatus("found");
            navigator.vibrate?.(80);
            scanner?.stop();
            router.push(`/negocio/clientes/${code}`);
          },
          { preferredCamera: "environment", highlightScanRegion: false, highlightCodeOutline: false, maxScansPerSecond: 8 },
        );
        await scanner.start();
        setStatus("ready");
      } catch (e) {
        setStatus("error");
        setError(
          String(e).includes("NotAllowed") || String(e).toLowerCase().includes("permission")
            ? "Necesitamos permiso para usar la cámara. Habilitalo en el navegador y recargá la página."
            : "No pudimos abrir la cámara. Podés buscar al cliente por su código.",
        );
      }
    })();
    return () => {
      scanner?.stop();
      scanner?.destroy();
    };
  }, [router]);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-[2rem] bg-ink shadow-2xl">
      <video ref={video} className="size-full object-cover" muted playsInline />
      {/* Marco de enfoque */}
      {status !== "error" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative size-[62%]">
            {["left-0 top-0 border-l-4 border-t-4 rounded-tl-3xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-3xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-3xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-3xl"].map((c) => (
              <span key={c} className={`absolute size-10 border-gold ${c}`} />
            ))}
          </div>
        </div>
      )}
      {(status === "loading" || status === "found") && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/70 text-white">
          <Loader2 className="size-8 animate-spin" />
          <p className="text-sm">{status === "found" ? "Cliente encontrado…" : "Abriendo la cámara…"}</p>
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-white">
          <CameraOff className="size-10 text-stone-400" />
          <p className="text-sm">{error}</p>
        </div>
      )}
    </div>
  );
}
