"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { destroySession, getUser, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { deleteUserAccount } from "@/lib/account";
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

/** Borrar la cuenta para siempre. Pide la contraseña y escribir BORRAR, para que no sea un toque accidental. */
export async function deleteAccountAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.isSuperadmin) return fail("La cuenta de administración no se puede borrar desde acá.");
  const password = String(data.get("deletePassword") ?? "");
  const confirm = String(data.get("confirm") ?? "").trim().toUpperCase();
  if (confirm !== "BORRAR") return fail("Revisá los datos marcados.", { confirm: ["Escribí BORRAR para confirmar."] });
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!row || !(await verifyPassword(password, row.hash)))
    return fail("Revisá los datos marcados.", { deletePassword: ["La contraseña no es correcta."] });
  try {
    await deleteUserAccount(user.id);
  } catch (e) {
    console.error("[cuenta] no se pudo borrar", user.id, e);
    return fail("No pudimos cancelar tu débito automático en Mercado Pago. Probá de nuevo en unos minutos.");
  }
  await destroySession();
  redirect("/cuenta-borrada");
}
