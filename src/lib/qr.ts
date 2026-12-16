import "server-only";
import QRCode from "qrcode";

/** QR en SVG (nítido en cualquier tamaño y fácil de leer por la cámara). */
export function qrSvg(text: string, opts: { dark?: string; light?: string } = {}) {
  return QRCode.toString(text, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: opts.dark ?? "#1c1917", light: opts.light ?? "#ffffff" },
  });
}
