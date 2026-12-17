import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, businessMembers, businesses, sessions, subscriptions, users } from "@/db/schema";
import { IS_PROD } from "./config";
import { subscriptionAccess } from "./subscription";

export const SESSION_COOKIE = "session";
/**
 * La sesión no vence: solo termina si la persona toca "Cerrar sesión" (o si cambia la contraseña).
 * En la base no tiene vencimiento real; la cookie dura el máximo que permiten los navegadores
 * (400 días) y el proxy la renueva en cada visita, así que mientras se use no caduca nunca.
 */
const NO_EXPIRY = new Date("9999-12-31T00:00:00Z");
export const SESSION_COOKIE_MAX_AGE = 400 * 24 * 60 * 60;
export const sessionCookieOptions = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_COOKIE_MAX_AGE,
};

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

// Sin 0/O, 1/I/L para que se pueda dictar o tipear sin confusiones.
const QR_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newQrCode(length = 10) {
  let s = "";
  for (let i = 0; i < length; i++) s += QR_ALPHABET[randomInt(QR_ALPHABET.length)];
  return s;
}

// ---------------------------------------------------------------------------
// Sesiones (token aleatorio en cookie httpOnly; en la base solo su hash)
// ---------------------------------------------------------------------------

/**
 * Cada inicio de sesión crea una sesión nueva y no toca las demás: la misma cuenta puede
 * estar abierta en varios celulares a la vez (por ejemplo, todo el equipo de un negocio).
 */
export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const userAgent = (await headers()).get("user-agent")?.slice(0, 200) ?? null;
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt: NO_EXPIRY, userAgent, lastSeenAt: new Date() });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  province: string | null;
  qrCode: string;
  isSuperadmin: boolean;
  emailVerified: boolean;
};

/** Usuario de la sesión actual (una sola consulta por request). */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      province: users.province,
      qrCode: users.qrCode,
      isSuperadmin: users.isSuperadmin,
      emailVerifiedAt: users.emailVerifiedAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!row) return null;
  // Última actividad del dispositivo (como mucho una escritura por hora).
  const hourAgo = new Date(Date.now() - 3600_000);
  db.update(sessions)
    .set({ lastSeenAt: new Date() })
    .where(and(eq(sessions.id, sha256(token)), or(isNull(sessions.lastSeenAt), lt(sessions.lastSeenAt, hourAgo))))
    .catch(() => {});
  const { emailVerifiedAt, ...u } = row;
  return { ...u, emailVerified: !!emailVerifiedAt };
});

export async function requireUser(next = "/billetera") {
  const user = await getUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireSuperadmin() {
  const user = await requireUser("/admin");
  if (!user.isSuperadmin) redirect("/billetera");
  return user;
}

/** Negocio del que el usuario es dueño, con el estado de la suscripción. (No hay rol de empleado.) */
export const getMembership = cache(async (userId: number) => {
  const [row] = await db
    .select({ business: businesses, role: businessMembers.role, subscription: subscriptions })
    .from(businessMembers)
    .innerJoin(businesses, eq(businesses.id, businessMembers.businessId))
    .leftJoin(subscriptions, eq(subscriptions.businessId, businesses.id))
    .where(and(eq(businessMembers.userId, userId), eq(businessMembers.role, "owner")))
    .orderBy(businessMembers.createdAt)
    .limit(1);
  if (!row) return null;
  return { ...row, access: subscriptionAccess(row.subscription) };
});

/**
 * Para páginas y acciones del panel del negocio.
 * `needsActive`: si la operación requiere la suscripción al día.
 */
export async function requireBusiness(opts: { needsActive?: boolean; ownerOnly?: boolean } = {}) {
  const user = await requireUser("/negocio");
  const m = await getMembership(user.id);
  if (!m) redirect("/billetera");
  if (opts.ownerOnly && m.role !== "owner") redirect("/negocio");
  if (opts.needsActive && !m.access.active) redirect("/negocio/suscripcion");
  return { user, ...m };
}

/** A dónde va cada usuario al iniciar sesión. */
export async function homeFor(userId: number, isSuperadmin: boolean) {
  if (isSuperadmin) return "/admin";
  return (await getMembership(userId)) ? "/negocio" : "/billetera";
}

// ---------------------------------------------------------------------------
// Tokens de un solo uso (verificar mail, recuperar contraseña)
// ---------------------------------------------------------------------------

export async function createAuthToken(userId: number, type: "verify_email" | "reset_password") {
  const token = randomBytes(32).toString("base64url");
  const hours = type === "reset_password" ? 1 : 72;
  await db.insert(authTokens).values({
    userId,
    type,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + hours * 3_600_000),
  });
  return token;
}

/** Marca el token como usado y devuelve el id del usuario, o null si no sirve. */
export async function consumeAuthToken(token: string, type: "verify_email" | "reset_password") {
  const [row] = await db
    .select()
    .from(authTokens)
    .where(
      and(
        eq(authTokens.tokenHash, sha256(token)),
        eq(authTokens.type, type),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) return null;
  const [res] = await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(authTokens.id, row.id), isNull(authTokens.usedAt)));
  return res.affectedRows === 1 ? row.userId : null;
}

export async function revokeAllSessions(userId: number) {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

/** Sesión del dispositivo actual (su id en la base), para marcarla en la lista de dispositivos. */
export async function currentSessionId() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha256(token) : null;
}
