/**
 * Datos iniciales: rubros, configuración y superadministrador.
 * Uso: npm run db:seed   (se puede correr varias veces sin duplicar nada)
 */
import "dotenv/config";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { categories, settings, users } from "../src/db/schema";
import { databaseCredentials } from "../src/db/connection";

const CATEGORIES = [
  ["peluqueria", "Peluquería"],
  ["barberia", "Barbería"],
  ["unas", "Manicura y uñas"],
  ["estetica", "Centro de estética"],
  ["pestanas-cejas", "Pestañas y cejas"],
  ["masajes", "Masajes y bienestar"],
  ["maquillaje", "Maquillaje"],
  ["depilacion", "Depilación"],
  ["spa", "Spa"],
  ["otros", "Otros servicios"],
] as const;

async function main() {
  const conn = await mysql.createConnection({ ...databaseCredentials(), timezone: "Z" });
  await conn.query("SET time_zone = '+00:00'");
  const db = drizzle(conn);

  for (const [i, [slug, name]] of CATEGORIES.entries()) {
    await db.insert(categories).values({ slug, name, sort: i }).onDuplicateKeyUpdate({ set: { name, sort: i } });
  }
  console.log(`✓ ${CATEGORIES.length} rubros`);

  for (const [key, value] of [["plan_basic_price", "3000"], ["plan_featured_price", "5000"], ["trial_days", "30"], ["launch_promo", "1"]] as const) {
    await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { key } });
  }
  console.log("✓ configuración (precio y días de prueba; no pisa valores ya cambiados)");

  const email = (process.env.SEED_ADMIN_EMAIL || "").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "";
  if (email && password) {
    const [existing] = await db.select().from(users).where(eq(users.email, email));
    if (existing) {
      await db.update(users).set({ isSuperadmin: true }).where(eq(users.id, existing.id));
      console.log(`✓ ${email} ya existía: ahora es superadmin`);
    } else {
      const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
      const qrCode = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
      await db.insert(users).values({
        name: "Administración",
        email,
        passwordHash: await bcrypt.hash(password, 10),
        qrCode,
        isSuperadmin: true,
        emailVerifiedAt: new Date(),
      });
      console.log(`✓ superadmin creado: ${email}`);
    }
  }
  await conn.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
