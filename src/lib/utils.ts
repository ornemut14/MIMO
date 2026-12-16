// Utilidades que sirven tanto en el servidor como en el navegador.

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** "ABCDEFGHJK" → "ABCDE-FGHJK" */
export function formatQrCode(code: string) {
  return code.length > 5 ? `${code.slice(0, 5)}-${code.slice(5)}` : code;
}

/** Normaliza lo que tipea el negocio a mano: "abcde fghjk" → "ABCDEFGHJK". */
export function normalizeQrCode(input: string) {
  const s = input.trim();
  const fromUrl = s.match(/\/c\/([A-Za-z0-9-]+)\/?$/);
  return (fromUrl ? fromUrl[1] : s).toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "negocio"
  );
}

export function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * 86_400_000);
}

const dateFmt = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Argentina/Buenos_Aires",
});
const dateTimeFmt = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

export const fmtDate = (d: Date | null | undefined) => (d ? dateFmt.format(d) : "—");
export const fmtDateTime = (d: Date | null | undefined) => (d ? dateTimeFmt.format(d) : "—");

export function fmtMoney(n: number | string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(
    Number(n),
  );
}

export function daysUntil(d: Date | null | undefined) {
  if (!d) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

/** Fecha de hace `n` días (para filtros de reportes). */
export function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}

/** Inicio del día de hoy en Argentina (UTC-3), expresado en UTC. */
export function startOfTodayAR() {
  const ymd = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  return new Date(`${ymd}T03:00:00Z`);
}
