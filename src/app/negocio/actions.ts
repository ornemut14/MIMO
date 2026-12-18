"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { after } from "next/server";
import { and, eq, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  businessCustomers,
  businessReminders,
  businesses,
  notificationLog,
  programRewards,
  programs,
  REWARD_TYPES,
  STAMP_ICONS,
  users,
} from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { fail, formToObject, zodErrors, type FormState } from "@/lib/form-state";
import { addStamps, LoyaltyError, redeemReward, type AddStampsResult } from "@/lib/loyalty";
import { validateMilestones } from "@/lib/stamps";
import { deleteUpload, saveImage, UploadError } from "@/lib/uploads";
import { normalizeQrCode } from "@/lib/utils";
import { isProvinceSlug } from "@/lib/provinces";
import { resolveLocation } from "@/lib/georef";
import { pushEnabled, sendPush } from "@/lib/push";
import { CUSTOM_KEY, fillTemplate, findTemplate } from "@/lib/reminders";
import { logError } from "@/lib/monitor";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function clientByCode(code: string) {
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.qrCode, normalizeQrCode(code))).limit(1);
  return u ?? null;
}

// ---------------------------------------------------------------------------
// Sellos y premios
// ---------------------------------------------------------------------------

export async function addStampsAction(input: {
  code: string;
  programId: number;
  quantity: number;
  requestId: string;
  note?: string;
}): Promise<Result<AddStampsResult>> {
  const { user, business } = await requireBusiness({ needsActive: true });
  const parsed = z
    .object({
      code: z.string().min(4).max(40),
      programId: z.number().int().positive(),
      quantity: z.number().int().min(1, "Elegí al menos 1 sello.").max(100, "Máximo 100 sellos por vez."),
      requestId: z.string().min(8).max(64),
      note: z.string().max(200).optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  const client = await clientByCode(parsed.data.code);
  if (!client) return { ok: false, error: "No encontramos al cliente." };
  try {
    const data = await addStamps({
      businessId: business.id,
      programId: parsed.data.programId,
      clientUserId: client.id,
      actorId: user.id,
      quantity: parsed.data.quantity,
      requestId: parsed.data.requestId,
      note: parsed.data.note,
    });
    refresh();
    // Aviso push a la clienta, después de responder (no demora la pantalla del negocio).
    if (!data.duplicate) after(() => notifyStamps(client.id, business, data, parsed.data.quantity));
    return { ok: true, data };
  } catch (e) {
    if (e instanceof LoyaltyError) return { ok: false, error: e.message };
    await logError("sellos", e);
    return { ok: false, error: "No se pudieron guardar los sellos. Probá de nuevo." };
  }
}

async function notifyStamps(userId: number, business: { id: number; name: string }, r: AddStampsResult, quantity: number) {
  try {
    const reward = r.unlocked.length > 0;
    const left = r.totalStamps - r.stamps;
    const delivered = await sendPush(userId, {
      title: reward ? `¡Ganaste un premio en ${business.name}! 🎁` : `+${quantity} ${quantity === 1 ? "sello" : "sellos"} en ${business.name}`,
      body: reward
        ? `${r.unlocked.join(", ")}. Mostralo en tu próxima visita.`
        : left > 0
          ? `Llevás ${r.stamps} de ${r.totalStamps}. Te ${left === 1 ? "falta 1 sello" : `faltan ${left} sellos`} para tu premio.`
          : "¡Completaste la tarjeta!",
      url: `/billetera/tarjeta/${r.cardId}`,
      tag: `tarjeta-${r.cardId}`,
    });
    if (delivered) await db.insert(notificationLog).values({ businessId: business.id, userId, kind: reward ? "reward" : "stamps", delivered });
  } catch (e) {
    await logError("push", e);
  }
}

export async function redeemRewardAction(cardRewardId: number): Promise<Result<null>> {
  const { user, business } = await requireBusiness({ needsActive: true });
  try {
    await redeemReward({ businessId: business.id, cardRewardId, actorId: user.id });
    refresh();
    return { ok: true, data: null };
  } catch (e) {
    if (e instanceof LoyaltyError) return { ok: false, error: e.message };
    await logError("premios", e);
    return { ok: false, error: "No se pudo registrar la entrega." };
  }
}

/** Buscar cliente por código, email o celular (si no se puede escanear). */
export async function findClientAction(_: FormState, data: FormData): Promise<FormState> {
  const { business } = await requireBusiness({ needsActive: true });
  const q = String(data.get("q") ?? "").trim();
  if (q.length < 3) return fail("Escribí el código, el email o el celular del cliente.");
  const code = normalizeQrCode(q);
  const digits = q.replace(/\D/g, "");
  const [byCode] = await db.select({ qrCode: users.qrCode }).from(users).where(eq(users.qrCode, code)).limit(1);
  if (byCode) redirect(`/negocio/clientes/${byCode.qrCode}`);

  // Por email o celular, solo entre clientes de este negocio (no se expone a toda la base).
  const found = await db
    .select({ qrCode: users.qrCode })
    .from(users)
    .innerJoin(businessCustomers, and(eq(businessCustomers.userId, users.id), eq(businessCustomers.businessId, business.id)))
    .where(or(eq(users.email, q.toLowerCase()), digits.length >= 6 ? eq(users.phone, q) : undefined))
    .limit(2);
  if (found.length === 1) redirect(`/negocio/clientes/${found[0].qrCode}`);
  return fail("No encontramos a ese cliente. Si es nuevo, pedile que te muestre su QR desde la app.");
}

// ---------------------------------------------------------------------------
// Programas de fidelización
// ---------------------------------------------------------------------------

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido.");
const programSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, "Poné un nombre a la tarjeta.").max(120),
  description: z.string().trim().max(300).optional().default(""),
  totalStamps: z.number().int().min(1, "Mínimo 1 sello.").max(50, "Máximo 50 sellos."),
  stampIcon: z.enum(STAMP_ICONS),
  bgColor: hex,
  fgColor: hex,
  accentColor: hex,
  terms: z.string().trim().max(2000).optional().default(""),
  cardValidityDays: z.number().int().min(1).max(3650).nullable(),
  isPublic: z.boolean(),
  rewards: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        stampsRequired: z.number().int(),
        type: z.enum(REWARD_TYPES),
        title: z.string().trim().min(2, "Describí el premio.").max(120),
        value: z.number().min(0).max(100_000_000).nullable(),
      }),
    )
    .max(20),
});
export type ProgramInput = z.input<typeof programSchema>;

export async function saveProgramAction(input: ProgramInput): Promise<Result<{ id: number }>> {
  const { business } = await requireBusiness({ needsActive: true });
  const parsed = programSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisá los datos." };
  const p = parsed.data;
  const err = validateMilestones(p.totalStamps, p.rewards.map((r) => r.stampsRequired));
  if (err) return { ok: false, error: err };
  for (const r of p.rewards) if (r.type === "percent" && r.value !== null && r.value > 100) return { ok: false, error: "Un descuento no puede superar el 100%." };

  const values = {
    name: p.name,
    description: p.description || null,
    totalStamps: p.totalStamps,
    stampIcon: p.stampIcon,
    bgColor: p.bgColor,
    fgColor: p.fgColor,
    accentColor: p.accentColor,
    terms: p.terms || null,
    cardValidityDays: p.cardValidityDays,
    isPublic: p.isPublic,
  };

  const id = await db.transaction(async (tx) => {
    let programId: number;
    if (p.id) {
      const [own] = await tx
        .select({ id: programs.id })
        .from(programs)
        .where(and(eq(programs.id, p.id), eq(programs.businessId, business.id)));
      if (!own) throw new LoyaltyError("El programa no existe.");
      await tx.update(programs).set(values).where(eq(programs.id, p.id));
      programId = p.id;
    } else {
      const [res] = await tx.insert(programs).values({ ...values, businessId: business.id });
      programId = res.insertId;
    }

    // Premios: se actualizan los que siguen, se agregan los nuevos y se archivan los quitados
    // (no se borran, porque pueden estar en premios ya ganados).
    const current = await tx.select().from(programRewards).where(eq(programRewards.programId, programId));
    const keep = new Set<number>();
    for (const r of p.rewards) {
      const v = { stampsRequired: r.stampsRequired, type: r.type, title: r.title, value: r.value === null ? null : String(r.value), archived: false };
      const existing = r.id ? current.find((c) => c.id === r.id) : undefined;
      if (existing) {
        keep.add(existing.id);
        await tx.update(programRewards).set(v).where(eq(programRewards.id, existing.id));
      } else {
        await tx.insert(programRewards).values({ ...v, programId });
      }
    }
    const remove = current.filter((c) => !keep.has(c.id) && !c.archived).map((c) => c.id);
    if (remove.length) await tx.update(programRewards).set({ archived: true }).where(inArray(programRewards.id, remove));
    return programId;
  }).catch((e) => {
    if (e instanceof LoyaltyError) return e;
    throw e;
  });
  if (id instanceof LoyaltyError) return { ok: false, error: id.message };
  refresh();
  return { ok: true, data: { id } };
}

export async function setProgramStatusAction(programId: number, status: "active" | "paused" | "ended") {
  const { business } = await requireBusiness({ needsActive: true });
  await db
    .update(programs)
    .set({ status })
    .where(and(eq(programs.id, programId), eq(programs.businessId, business.id)));
  refresh();
}

// ---------------------------------------------------------------------------
// Datos del negocio
// ---------------------------------------------------------------------------

export async function updateBusinessAction(_: FormState, data: FormData): Promise<FormState> {
  const { business, role } = await requireBusiness();
  if (role !== "owner") return fail("Solo el dueño puede cambiar los datos del negocio.");
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Escribí el nombre.").max(120),
      categoryId: z.coerce.number().int().positive("Elegí un rubro."),
      province: z.string().refine(isProvinceSlug, "Elegí tu provincia."),
      city: z.string().trim().max(120).optional(),
      lat: z.string().max(30).optional(),
      lng: z.string().max(30).optional(),
      description: z.string().trim().max(1000).optional(),
      address: z.string().trim().max(200).optional(),
      phone: z.string().trim().max(40).optional(),
      instagram: z.string().trim().max(80).optional(),
      isPublic: z.string().optional(),
    })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);

  let logoPath = business.logoPath;
  const logo = data.get("logo");
  try {
    if (logo instanceof File && logo.size > 0) logoPath = await saveImage(logo, "logos", String(business.id));
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, { logo: [e.message] });
    throw e;
  }
  if (data.get("removeLogo") === "1") logoPath = null;

  const d = parsed.data;
  const location = await resolveLocation(d);
  await db
    .update(businesses)
    .set({
      name: d.name,
      categoryId: d.categoryId,
      province: d.province,
      ...location,
      description: d.description || null,
      address: d.address || null,
      phone: d.phone || null,
      instagram: d.instagram?.replace(/^@/, "") || null,
      isPublic: d.isPublic === "on",
      logoPath,
    })
    .where(eq(businesses.id, business.id));
  if (logoPath !== business.logoPath) await deleteUpload(business.logoPath);
  refresh();
  return { ok: true, message: "Cambios guardados." };
}


// ---------------------------------------------------------------------------
// Avisos push (recordatorio automático)
// ---------------------------------------------------------------------------

export async function saveReminderAction(_: FormState, data: FormData): Promise<FormState> {
  const { business } = await requireBusiness({ ownerOnly: true });
  const parsed = z
    .object({
      enabled: z.preprocess((v) => v === "on", z.boolean()),
      templateKey: z.string().min(1).max(60),
      title: z.string().trim().min(3, "Escribí un título.").max(60, "Máximo 60 caracteres."),
      body: z.string().trim().min(5, "Escribí el mensaje.").max(180, "Máximo 180 caracteres."),
      intervalDays: z.coerce.number().int().min(3, "Mínimo 3 días.").max(180, "Máximo 180 días."),
    })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  const v = parsed.data;
  const templateKey = v.templateKey === CUSTOM_KEY || findTemplate(v.templateKey) ? v.templateKey : CUSTOM_KEY;
  const values = { ...v, templateKey, updatedAt: new Date() };
  await db
    .insert(businessReminders)
    .values({ businessId: business.id, ...values })
    .onDuplicateKeyUpdate({ set: values });
  refresh();
  return {
    ok: true,
    message: v.enabled
      ? `Listo. Cada clienta va a recibir el aviso ${v.intervalDays} días después de su última visita.`
      : "Guardado. Los avisos automáticos están apagados.",
  };
}

/** Manda el aviso al celular del dueño, para ver cómo queda. */
export async function sendTestReminderAction(input: { title: string; body: string }): Promise<Result<{ delivered: number }>> {
  const { business, user } = await requireBusiness({ ownerOnly: true });
  if (!pushEnabled()) return { ok: false, error: "Los avisos push todavía no están configurados en el servidor." };
  const vars = { name: user.name, business: business.name };
  const title = fillTemplate(String(input.title ?? "").slice(0, 60), vars);
  const body = fillTemplate(String(input.body ?? "").slice(0, 180), vars);
  if (!title || !body) return { ok: false, error: "Completá el título y el mensaje." };
  const delivered = await sendPush(user.id, { title, body, url: `/n/${business.slug}`, tag: "prueba" });
  if (!delivered) return { ok: false, error: "No tenés los avisos activados en este dispositivo. Activalos desde Mi perfil y probá de nuevo." };
  await db.insert(notificationLog).values({ businessId: business.id, userId: user.id, kind: "test", delivered });
  return { ok: true, data: { delivered } };
}
