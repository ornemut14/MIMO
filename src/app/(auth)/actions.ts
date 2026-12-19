"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { businessMembers, businesses, categories, settings, subscriptions, users } from "@/db/schema";
import {
  consumeAuthToken,
  createAuthToken,
  createSession,
  destroySession,
  getUser,
  hashPassword,
  homeFor,
  newQrCode,
  revokeAllSessions,
  verifyPassword,
} from "@/lib/auth";
import { APP_NAME, APP_URL } from "@/lib/config";
import { fail, formToObject, zodErrors, type FormState } from "@/lib/form-state";
import { sendMail } from "@/lib/mail";
import { clientIp, tooMany } from "@/lib/rate-limit";
import { getSettings, saveSetting, SETTING_DEFAULTS } from "@/lib/settings";
import { getFeaturedSnapshot } from "@/lib/featured";
import { resolveLocation } from "@/lib/georef";
import { addDays, slugify } from "@/lib/utils";
import { isProvinceSlug } from "@/lib/provinces";

const email = z.string().trim().toLowerCase().pipe(z.email("Ingresá un email válido."));
const password = z.string().min(8, "Usá al menos 8 caracteres.").max(100);
const name = z.string().trim().min(2, "Escribí tu nombre.").max(120);

/** Solo rutas internas, para no redirigir a otro sitio. */
function safeNext(next: unknown) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

// ---------------------------------------------------------------------------

export async function loginAction(_: FormState, data: FormData): Promise<FormState> {
  const parsed = z.object({ email, password: z.string().min(1, "Escribí tu contraseña.") }).safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  const ip = await clientIp();
  if (tooMany(`login:${ip}`, 20, 15 * 60_000) || tooMany(`login:${parsed.data.email}`, 8, 15 * 60_000))
    return fail("Demasiados intentos. Esperá unos minutos y probá de nuevo.");

  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash)))
    return fail("El email o la contraseña no son correctos.");

  await createSession(user.id);
  redirect(safeNext(data.get("next")) ?? (await homeFor(user.id, user.isSuperadmin)));
}

/**
 * Primer paso del ingreso: con el email sabemos si ya tiene cuenta (pedimos la contraseña)
 * o si es nueva (pedimos nombre y contraseña). Así la clienta no tiene que elegir entre
 * "ingresar" y "registrarse".
 */
export async function checkEmailAction(raw: string): Promise<{ ok: true; exists: boolean; firstName?: string } | { ok: false; error: string }> {
  const parsed = email.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Ingresá un email válido." };
  if (tooMany(`check:${await clientIp()}`, 40, 15 * 60_000)) return { ok: false, error: "Demasiados intentos. Esperá unos minutos." };
  const [u] = await db.select({ name: users.name }).from(users).where(eq(users.email, parsed.data)).limit(1);
  return u ? { ok: true, exists: true, firstName: u.name.split(" ")[0] } : { ok: true, exists: false };
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

// ---------------------------------------------------------------------------

async function insertUser(values: { name: string; email: string; phone?: string | null; password: string }) {
  const passwordHash = await hashPassword(values.password);
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const [res] = await db.insert(users).values({
        name: values.name,
        email: values.email,
        phone: values.phone || null,
        passwordHash,
        qrCode: newQrCode(),
      });
      return res.insertId;
    } catch (e) {
      const msg = String((e as { cause?: { message?: string } }).cause?.message ?? e);
      if (msg.includes("users_email_unique") || msg.includes("'email'")) return null;
      if (!msg.includes("qr_code")) throw e; // si chocó el código QR (rarísimo), probamos otro
    }
  }
  throw new Error("No se pudo generar un código QR único");
}

async function sendVerification(userId: number, to: string, userName: string) {
  const token = await createAuthToken(userId, "verify_email");
  await sendMail(
    to,
    `Confirmá tu email en ${APP_NAME}`,
    `¡Hola, ${userName.split(" ")[0]}!`,
    `Gracias por sumarte a ${APP_NAME}. Confirmá tu email para proteger tu cuenta.`,
    { label: "Confirmar email", url: `${APP_URL}/verificar/${token}` },
  );
}

async function emailTaken(e: string) {
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, e)).limit(1);
  return !!u;
}

export async function registerClientAction(_: FormState, data: FormData): Promise<FormState> {
  if (data.get("website")) return fail("No se pudo crear la cuenta."); // trampa para robots
  const parsed = z
    .object({ name, email, phone: z.string().trim().max(40).optional(), password })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  if (tooMany(`register:${await clientIp()}`, 10, 60 * 60_000))
    return fail("Se crearon demasiadas cuentas desde esta conexión. Probá más tarde.");
  if (await emailTaken(parsed.data.email))
    return fail("Ya hay una cuenta con ese email.", { email: ["Ya hay una cuenta con ese email. Ingresá con tu contraseña."] });

  const id = await insertUser(parsed.data);
  if (!id) return fail("Ya hay una cuenta con ese email.");
  await sendVerification(id, parsed.data.email, parsed.data.name);
  await createSession(id);
  redirect(safeNext(data.get("next")) ?? "/billetera");
}

async function uniqueSlug(base: string) {
  const root = slugify(base);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    const [b] = await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.slug, slug)).limit(1);
    if (!b) return slug;
  }
  return `${root}-${Date.now().toString(36)}`;
}

type NewBusiness = { businessName: string; categoryId: number; province: string; city?: string; lat?: string; lng?: string };

/**
 * Crea el negocio, lo vincula al usuario como dueño y arranca la prueba gratis.
 * Con la promoción de lanzamiento prendida, mientras queden lugares en Destacados
 * el negocio arranca con el plan Destacado durante toda la prueba.
 */
async function createBusinessFor(userId: number, b: NewBusiness) {
  const { trialDays, prices, launchPromo } = await getSettings();
  const slug = await uniqueSlug(b.businessName);
  const location = await resolveLocation(b);
  // La fila de la promoción tiene que existir para poder bloquearla (ver abajo).
  if (launchPromo) {
    const [row] = await db.select().from(settings).where(eq(settings.key, "launch_promo"));
    if (!row) await saveSetting("launch_promo", SETTING_DEFAULTS.launch_promo);
  }
  return db.transaction(async (tx) => {
    let plan: "basic" | "featured" = "basic";
    if (launchPromo) {
      // Bloquea la promoción mientras se cuenta: si se registran dos a la vez, no se pasan de 5.
      await tx.execute(sql`select ${settings.value} from ${settings} where ${settings.key} = 'launch_promo' for update`);
      const zone = { province: b.province, city: b.city?.trim() || null };
      if ((await getFeaturedSnapshot(new Date(), zone)).spotsLeft > 0) plan = "featured";
    }
    const [res] = await tx.insert(businesses).values({
      name: b.businessName,
      slug,
      categoryId: b.categoryId,
      province: b.province,
      ...location,
      primaryColor: "#8b5e45",
    });
    await tx.insert(businessMembers).values({ businessId: res.insertId, userId, role: "owner" });
    await tx.insert(subscriptions).values({
      businessId: res.insertId,
      status: "trialing",
      trialEndsAt: addDays(new Date(), trialDays),
      plan,
      nextPlan: plan,
      amount: String(prices[plan]),
    });
    return { plan };
  });
}

const businessFields = {
  businessName: z.string().trim().min(2, "Escribí el nombre del negocio.").max(120),
  categoryId: z.coerce.number({ error: "Elegí un rubro." }).int().positive("Elegí un rubro."),
  province: z.string().refine(isProvinceSlug, "Elegí tu provincia."),
  city: z.string().trim().max(120).optional(),
  lat: z.string().max(30).optional(),
  lng: z.string().max(30).optional(),
};

export async function registerBusinessAction(_: FormState, data: FormData): Promise<FormState> {
  if (data.get("website")) return fail("No se pudo crear la cuenta.");
  const current = await getUser();

  if (current) {
    // Ya tiene cuenta (por ejemplo, como cliente): solo creamos el negocio.
    const parsed = z.object(businessFields).safeParse(formToObject(data));
    if (!parsed.success) return zodErrors(parsed.error);
    const [existing] = await db.select().from(businessMembers).where(eq(businessMembers.userId, current.id)).limit(1);
    if (existing) redirect("/negocio");
    if (!(await validCategory(parsed.data.categoryId))) return fail("Elegí un rubro.", { categoryId: ["Elegí un rubro."] });
    const { plan } = await createBusinessFor(current.id, parsed.data);
    redirect(`/negocio?bienvenida=${plan === "featured" ? "destacado" : "1"}`);
  }

  const parsed = z.object({ ...businessFields, name, email, password }).safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  if (tooMany(`register:${await clientIp()}`, 10, 60 * 60_000))
    return fail("Se crearon demasiadas cuentas desde esta conexión. Probá más tarde.");
  if (!(await validCategory(parsed.data.categoryId))) return fail("Elegí un rubro.", { categoryId: ["Elegí un rubro."] });
  if (await emailTaken(parsed.data.email))
    return fail("Ya hay una cuenta con ese email.", {
      email: ["Ya hay una cuenta con ese email. Ingresá y después creá tu negocio."],
    });

  const id = await insertUser(parsed.data);
  if (!id) return fail("Ya hay una cuenta con ese email.");
  const { plan } = await createBusinessFor(id, parsed.data);
  await sendVerification(id, parsed.data.email, parsed.data.name);
  await createSession(id);
  redirect(`/negocio?bienvenida=${plan === "featured" ? "destacado" : "1"}`);
}

async function validCategory(id: number) {
  const [c] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, id)).limit(1);
  return !!c;
}

// ---------------------------------------------------------------------------

export async function forgotAction(_: FormState, data: FormData): Promise<FormState> {
  const parsed = z.object({ email }).safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);
  const ok: FormState = {
    ok: true,
    message: "Si el email está registrado, te enviamos un enlace para crear una contraseña nueva. Revisá tu correo.",
  };
  if (tooMany(`forgot:${await clientIp()}`, 5, 15 * 60_000)) return ok;

  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  if (user) {
    const token = await createAuthToken(user.id, "reset_password");
    await sendMail(
      user.email,
      `Recuperá tu contraseña de ${APP_NAME}`,
      "Crear una contraseña nueva",
      "Recibimos un pedido para cambiar tu contraseña. El enlace vale por 1 hora. Si no fuiste vos, ignorá este mail.",
      { label: "Crear contraseña nueva", url: `${APP_URL}/restablecer/${token}` },
    );
  }
  return ok;
}

export async function resetAction(_: FormState, data: FormData): Promise<FormState> {
  const parsed = z
    .object({ token: z.string().min(10), password, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Las contraseñas no coinciden." })
    .safeParse(formToObject(data));
  if (!parsed.success) return zodErrors(parsed.error);

  const userId = await consumeAuthToken(parsed.data.token, "reset_password");
  if (!userId) return fail("El enlace venció o ya se usó. Pedí uno nuevo.");
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password), emailVerifiedAt: new Date() })
    .where(eq(users.id, userId));
  await revokeAllSessions(userId);
  await createSession(userId);
  const [u] = await db.select({ isSuperadmin: users.isSuperadmin }).from(users).where(eq(users.id, userId));
  redirect(await homeFor(userId, u.isSuperadmin));
}

export async function resendVerificationAction(): Promise<FormState> {
  const user = await getUser();
  if (!user) return fail("Ingresá de nuevo.");
  if (user.emailVerified) return { ok: true, message: "Tu email ya está confirmado." };
  if (tooMany(`verify:${user.id}`, 3, 60 * 60_000)) return fail("Ya te enviamos varios mails. Probá más tarde.");
  await sendVerification(user.id, user.email, user.name);
  return { ok: true, message: `Te enviamos un mail a ${user.email}.` };
}
