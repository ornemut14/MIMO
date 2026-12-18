import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { PlanId } from "./plans";

/** Valores que el superadmin cambia desde su panel. */
export const SETTING_DEFAULTS = {
  plan_basic_price: "3000",
  plan_featured_price: "5000",
  trial_days: "30",
  /** Promoción de lanzamiento: los primeros negocios entran como Destacados durante la prueba ("1" prendida). */
  launch_promo: "1",
  /** Contacto de soporte que ven negocios y clientas (se carga desde Admin → Planes y prueba). */
  support_whatsapp: "",
  support_email: "",
  /** Última vez que corrieron los recordatorios automáticos (lo muestra Monitoreo). */
  reminders_last_run: "",
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSettings() {
  const rows = await db.select().from(settings);
  const out: Record<SettingKey, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return {
    /** Precio mensual vigente de cada plan. */
    prices: { basic: Number(out.plan_basic_price), featured: Number(out.plan_featured_price) } as Record<PlanId, number>,
    trialDays: Number(out.trial_days),
    launchPromo: out.launch_promo === "1",
    support: supportContact(out.support_whatsapp, out.support_email),
  };
}

export async function saveSetting(key: SettingKey, value: string) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}

export async function getSetting(key: SettingKey) {
  const [row] = await db.select().from(settings).where(eq(settings.key, key));
  return row?.value ?? SETTING_DEFAULTS[key];
}

/** «30 días» → «1 mes»; el resto, en días. */
export function trialLabel(days: number) {
  if (days === 30 || days === 31) return "1 mes";
  if (days === 60) return "2 meses";
  return `${days} días`;
}

/** WhatsApp y mail de soporte, con los links listos. Vacíos si no se cargaron. */
export function supportContact(whatsapp: string, email: string) {
  const digits = whatsapp.replace(/\D/g, "");
  // Celular argentino: 54 + 9 + característica sin 0 + número sin 15.
  const wa = !digits ? "" : digits.startsWith("54") ? digits : `549${digits.replace(/^0/, "")}`;
  return {
    whatsapp: whatsapp.trim(),
    whatsappUrl: wa ? `https://wa.me/${wa}` : null,
    email: email.trim(),
    emailUrl: email.trim() ? `mailto:${email.trim()}` : null,
  };
}

export type SupportContact = ReturnType<typeof supportContact>;
