/**
 * Recordatorios automáticos por rubro (sin base de datos: se prueban en reminders.test.ts).
 *
 * Cada negocio elige uno de los mensajes sugeridos para su rubro (o escribe el suyo)
 * y cada cuántos días después de la última visita se le manda a cada cliente.
 * En el texto se puede usar {nombre} (nombre de la clienta) y {negocio}.
 */

export type ReminderTemplate = { key: string; title: string; body: string; days: number };

export const REMINDER_TEMPLATES: Record<string, ReminderTemplate[]> = {
  barberia: [
    { key: "barberia-degrade", title: "¿Repasamos el degradé?", body: "{nombre}, ya pasó un mes de tu último corte. Te esperamos en {negocio} 💈", days: 30 },
    { key: "barberia-barba", title: "Tu barba pide mimos", body: "Pasate por {negocio} para un perfilado de barba. ¡Y sumá tu sello!", days: 15 },
    { key: "barberia-corte", title: "Hora de un corte nuevo", body: "{nombre}, ¿agendamos? En {negocio} tenés tu tarjeta esperando un sello más.", days: 21 },
  ],
  peluqueria: [
    { key: "peluqueria-corte", title: "¿Retocamos las puntas?", body: "{nombre}, ya pasaron unas semanas. Te esperamos en {negocio} ✂️", days: 45 },
    { key: "peluqueria-color", title: "¿Retocamos el color?", body: "Tu raíz ya se debe estar asomando. Reservá en {negocio} y sumá tu sello.", days: 35 },
    { key: "peluqueria-tratamiento", title: "Tu pelo merece un mimo", body: "Un tratamiento de hidratación en {negocio} y salís renovada, {nombre}.", days: 30 },
  ],
  unas: [
    { key: "unas-service", title: "¿Hacemos el service?", body: "{nombre}, ya pasaron 3 semanas de tus uñas. Te esperamos en {negocio} 💅", days: 21 },
    { key: "unas-esmaltado", title: "Uñas nuevas para la semana", body: "Pasate por {negocio} y elegí el color de esta temporada.", days: 14 },
  ],
  estetica: [
    { key: "estetica-limpieza", title: "Tu piel te extraña", body: "{nombre}, ya es momento de tu limpieza facial en {negocio} ✨", days: 30 },
    { key: "estetica-sesion", title: "Tenés una sesión pendiente", body: "Seguí con tu tratamiento en {negocio}. ¡Cada sesión suma un sello!", days: 15 },
  ],
  "pestanas-cejas": [
    { key: "pestanas-service", title: "¿Hacemos el service de pestañas?", body: "{nombre}, ya pasaron 3 semanas. Te esperamos en {negocio} 👁️", days: 21 },
    { key: "cejas-perfilado", title: "Cejas perfectas otra vez", body: "Es momento de perfilar tus cejas en {negocio}.", days: 20 },
  ],
  masajes: [
    { key: "masajes-relax", title: "¿Un rato para vos?", body: "{nombre}, tu cuerpo te pide un masaje. Te esperamos en {negocio} 🌿", days: 21 },
    { key: "masajes-descontractura", title: "Chau contracturas", body: "Reservá tu masaje descontracturante en {negocio} y sumá tu sello.", days: 30 },
  ],
  maquillaje: [
    { key: "maquillaje-evento", title: "¿Tenés un evento?", body: "En {negocio} te dejamos lista para brillar, {nombre} 💄", days: 30 },
    { key: "maquillaje-clase", title: "Aprendé a maquillarte", body: "Consultá por las clases de automaquillaje en {negocio}.", days: 60 },
  ],
  depilacion: [
    { key: "depilacion-sesion", title: "Toca tu próxima sesión", body: "{nombre}, mantené los resultados: reservá en {negocio}.", days: 28 },
    { key: "depilacion-cera", title: "Piel suave otra vez", body: "Ya pasó un mes. Te esperamos en {negocio} para tu depilación.", days: 30 },
  ],
  spa: [
    { key: "spa-dia", title: "Te merecés un día de spa", body: "{nombre}, desconectá un rato en {negocio} 🧖‍♀️", days: 30 },
    { key: "spa-circuito", title: "Volvé a relajarte", body: "Tu circuito de spa te espera en {negocio}. ¡Y sumás un sello!", days: 45 },
  ],
};

/** Mensajes genéricos (rubro "otros" o sin rubro). */
const GENERIC: ReminderTemplate[] = [
  { key: "general-extranamos", title: "¡Te extrañamos!", body: "{nombre}, hace rato que no pasás por {negocio}. Tu tarjeta te espera 💛", days: 30 },
  { key: "general-sello", title: "Te falta poco para tu premio", body: "Volvé a {negocio} y sumá un sello más en tu tarjeta.", days: 21 },
];

export const CUSTOM_KEY = "custom";

/** Opciones de intervalo que se ofrecen en el panel (en días). */
export const INTERVAL_OPTIONS = [7, 14, 15, 21, 28, 30, 35, 45, 60, 90] as const;

/** Mensajes sugeridos para un rubro (por slug), siempre con los genéricos al final. */
export function templatesFor(categorySlug: string | null | undefined): ReminderTemplate[] {
  const own = (categorySlug && REMINDER_TEMPLATES[categorySlug]) || [];
  return [...own, ...GENERIC];
}

export function findTemplate(key: string): ReminderTemplate | undefined {
  return [...Object.values(REMINDER_TEMPLATES).flat(), ...GENERIC].find((t) => t.key === key);
}

/** Reemplaza {nombre} y {negocio}. Usa solo el primer nombre de la clienta. */
export function fillTemplate(text: string, vars: { name: string; business: string }) {
  const first = vars.name.trim().split(/\s+/)[0] || "";
  return text
    .replaceAll("{nombre}", first)
    .replaceAll("{negocio}", vars.business)
    .replace(/^[,\s]+/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Cuántos recordatorios seguidos, sin que la clienta vuelva, se mandan como máximo. */
export const MAX_REMINDERS_WITHOUT_VISIT = 3;

/**
 * ¿Toca mandarle el recordatorio a esta clienta?
 * - Tienen que haber pasado `intervalDays` desde su última visita y desde el último recordatorio.
 * - Después de MAX_REMINDERS_WITHOUT_VISIT avisos sin que vuelva, se deja de insistir.
 * Devuelve el número de recordatorio (1, 2, 3) o null si no toca.
 */
export function reminderDue(opts: {
  lastVisit: Date;
  intervalDays: number;
  /** Recordatorios ya enviados desde esa última visita. */
  sentSinceVisit: number;
  lastSentAt: Date | null;
  now: Date;
}): number | null {
  const { lastVisit, intervalDays, sentSinceVisit, lastSentAt, now } = opts;
  if (intervalDays < 1 || sentSinceVisit >= MAX_REMINDERS_WITHOUT_VISIT) return null;
  const ms = intervalDays * 86_400_000;
  const from = lastSentAt && lastSentAt > lastVisit ? lastSentAt : lastVisit;
  if (now.getTime() - from.getTime() < ms) return null;
  return sentSinceVisit + 1;
}
