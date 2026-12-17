"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getUser, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { fail, formToObject, zodErrors, type FormState } from "@/lib/form-state";
import { joinProgram, LoyaltyError } from "@/lib/loyalty";
import { isProvinceSlug } from "@/lib/provinces";

/** Sumarse a un programa desde la página del negocio. */
export async function joinProgramAction(data: FormData) {
  const programId = Number(data.get("programId"));
  const slug = String(data.get("slug") ?? "");
  const user = await getUser();
  if (!user) redirect(`/registro?next=${encodeURIComponent(`/n/${slug}`)}`);
  try {
    const card = await joinProgram(programId, user.id);
    redirect(`/billetera/tarjeta/${card.id}?nueva=1`);
  } catch (e) {
    if (e instanceof LoyaltyError) redirect(`/n/${slug}?error=${encodeURIComponent(e.message)}`);
    throw e;
  }
}

export async function updateProfileAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Escribí tu nombre.").max(120),
      phone: z.string().trim().max(40).optional(),
      province: z
        .string()
        .optional()
        .refine((v) => !v || isProvinceSlug(v), "Elegí una provincia válida."),
    })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  await db
    .update(users)
    .set({
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      province: parsed.data.province && isProvinceSlug(parsed.data.province) ? parsed.data.province : null,
    })
    .where(eq(users.id, user.id));
  refresh();
  return { ok: true, message: "Datos guardados." };
}

/** Cambia la provincia del cliente desde "Explorar" para ver negocios de esa zona. */
export async function setProvinceAction(data: FormData) {
  const user = await requireUser();
  const province = String(data.get("province") ?? "");
  if (isProvinceSlug(province)) {
    await db.update(users).set({ province }).where(eq(users.id, user.id));
  }
  const next = String(data.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/billetera/explorar");
}

export async function changePasswordAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z
    .object({
      current: z.string().min(1, "Escribí tu contraseña actual."),
      password: z.string().min(8, "Usá al menos 8 caracteres.").max(100),
    })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!(await verifyPassword(parsed.data.current, row.hash)))
    return fail("La contraseña actual no es correcta.", { current: ["La contraseña actual no es correcta."] });
  await db.update(users).set({ passwordHash: await hashPassword(parsed.data.password) }).where(eq(users.id, user.id));
  return { ok: true, message: "Contraseña actualizada." };
}
