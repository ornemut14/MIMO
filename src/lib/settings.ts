import "server-only";
import { db } from "@/db";
import { settings } from "@/db/schema";

/** Valores que el superadmin cambia desde su panel. */
export const SETTING_DEFAULTS = {
  subscription_price: "9900",
  /** Precio de lanzamiento: si es mayor a 0, es lo que pagan los negocios que se registran ahora. */
  launch_price: "3000",
  trial_days: "14",
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSettings() {
  const rows = await db.select().from(settings);
  const out: Record<SettingKey, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  const regularPrice = Number(out.subscription_price);
  const launchPrice = Number(out.launch_price) || 0;
  const launch = launchPrice > 0 && launchPrice < regularPrice;
  return {
    /** Lo que paga un negocio que se registra hoy. */
    price: launch ? launchPrice : regularPrice,
    regularPrice,
    launchPrice,
    launch,
    trialDays: Number(out.trial_days),
  };
}

export async function saveSetting(key: SettingKey, value: string) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}
