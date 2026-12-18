import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2";
import * as schema from "./schema";
import { databaseCredentials } from "./connection";

// Un solo pool por proceso (en desarrollo, Next recarga módulos: lo guardamos en globalThis).
const g = globalThis as unknown as { __pool?: mysql.Pool };

function createPool() {
  const pool = mysql.createPool({
    ...databaseCredentials(),
    // En Vercel cada función abre su propio pool: pocas conexiones cada una para no agotar la base.
    connectionLimit: process.env.VERCEL ? 3 : 10,
    timezone: "Z",
  });
  // Todas las fechas se guardan en UTC, también los valores por defecto de MySQL.
  pool.on("connection", (conn) => {
    conn.query("SET time_zone = '+00:00'");
  });
  return pool;
}

const pool = (g.__pool ??= createPool());

export const db = drizzle(pool, { schema, mode: "default" });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
