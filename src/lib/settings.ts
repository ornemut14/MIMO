import "server-only";
import { db } from "@/db";
import { settings } from "@/db/schema";

/** Valores que el superadmin cambia desde su panel. */
export const SETTING_DEFAULTS = {
  subscription_price: "9900",
  trial_days: "14",
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSettings() {
  const rows = await db.select().from(settings);
  const out: Record<SettingKey, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return {
    price: Number(out.subscription_price),
    trialDays: Number(out.trial_days),
  };
}

export async function saveSetting(key: SettingKey, value: string) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}
