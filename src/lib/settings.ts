import "server-only";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { PlanId } from "./plans";

/** Valores que el superadmin cambia desde su panel. */
export const SETTING_DEFAULTS = {
  plan_basic_price: "3000",
  plan_featured_price: "5000",
  trial_days: "14",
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
  };
}

export async function saveSetting(key: SettingKey, value: string) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}
