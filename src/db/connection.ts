/**
 * Datos de conexión a MySQL, compartidos por la app, el seed y las migraciones.
 * - DATABASE_URL: mysql://usuario:clave@host:puerto/base
 * - DATABASE_CA (opcional): el certificado CA del proveedor (por ejemplo Aiven), en texto PEM.
 *   Si está, la conexión va cifrada y se verifica el servidor. En Vercel se pega tal cual,
 *   con sus saltos de línea (también se aceptan escritos como \n).
 */
export function databaseSsl() {
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n").trim();
  return ca ? { ca, rejectUnauthorized: true } : undefined;
}

/** La URL desarmada en partes (drizzle-kit necesita así los datos para poder usar SSL). */
export function databaseCredentials() {
  const url = new URL(process.env.DATABASE_URL || "mysql://root:@127.0.0.1:3306/tarjetero");
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    ssl: databaseSsl(),
  };
}
