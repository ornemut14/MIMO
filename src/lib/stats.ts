import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { provinceName } from "@/lib/provinces";

/** Fila genérica devuelta por db.execute. */
type Row = Record<string, unknown>;

async function rows<T extends Row>(q: SQL): Promise<T[]> {
  const [r] = (await db.execute(q)) as unknown as [T[]];
  return r;
}

/** Día de hoy en Argentina (UTC-3), como "AAAA-MM-DD". */
export function todayAR(now = new Date()) {
  return new Date(now.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
}

/** Lista de días (AAAA-MM-DD) desde hace `days - 1` hasta hoy, en hora argentina. */
export function dayList(days: number, now = new Date()) {
  const out: string[] = [];
  const base = new Date(todayAR(now) + "T12:00:00Z");
  for (let i = days - 1; i >= 0; i--) out.push(new Date(base.getTime() - i * 86_400_000).toISOString().slice(0, 10));
  return out;
}

/** Fecha de MySQL pasada a día argentino. */
const dayAR = (col: SQL) => sql`DATE_FORMAT(CONVERT_TZ(${col}, '+00:00', '-03:00'), '%Y-%m-%d')`;

export type Bar = { label: string; value: number };

function fill(days: string[], data: Row[], key: string) {
  const map = new Map(data.map((r) => [String(r.day), Number(r[key] ?? 0)]));
  return days.map((d) => map.get(d) ?? 0);
}

const byProvince = (data: Row[]): Bar[] =>
  data.map((r) => ({ label: r.province ? (provinceName(String(r.province)) ?? String(r.province)) : "Sin dato", value: Number(r.n) }));

export async function getStats(range: number) {
  const days = dayList(range);
  const from = days[0];
  const fromUtc = new Date(from + "T03:00:00Z"); // 00:00 en Argentina

  const [
    visitsByDay,
    [totals],
    visitsByProvince,
    visitsByRole,
    visitsByDevice,
    topPaths,
    referrers,
    clientsByDay,
    businessesByDay,
    clientsByProvince,
    businessesByProvince,
    businessesByCategory,
    stampsByDay,
    [counts],
  ] = await Promise.all([
    rows(sql`SELECT day, COUNT(DISTINCT visitor_id) AS visitors, COUNT(*) AS views FROM page_views WHERE day >= ${from} GROUP BY day`),
    rows(sql`SELECT COUNT(DISTINCT visitor_id) AS visitors, COUNT(*) AS views FROM page_views WHERE day >= ${from}`),
    rows(sql`SELECT province, COUNT(DISTINCT visitor_id) AS n FROM page_views WHERE day >= ${from} GROUP BY province ORDER BY n DESC`),
    rows(sql`SELECT role, COUNT(DISTINCT visitor_id) AS n FROM page_views WHERE day >= ${from} GROUP BY role ORDER BY n DESC`),
    rows(sql`SELECT device, COUNT(DISTINCT visitor_id) AS n FROM page_views WHERE day >= ${from} GROUP BY device ORDER BY n DESC`),
    rows(sql`SELECT REGEXP_REPLACE(path, '/[0-9]+', '/…') AS path, COUNT(*) AS n FROM page_views WHERE day >= ${from} GROUP BY 1 ORDER BY n DESC LIMIT 10`),
    rows(sql`SELECT referrer, COUNT(DISTINCT visitor_id) AS n FROM page_views WHERE day >= ${from} AND referrer IS NOT NULL GROUP BY referrer ORDER BY n DESC LIMIT 8`),
    rows(sql`SELECT ${dayAR(sql`u.created_at`)} AS day, COUNT(*) AS n FROM users u
      WHERE u.created_at >= ${fromUtc} AND u.is_superadmin = 0
        AND NOT EXISTS (SELECT 1 FROM business_members m WHERE m.user_id = u.id) GROUP BY day`),
    rows(sql`SELECT ${dayAR(sql`created_at`)} AS day, COUNT(*) AS n FROM businesses WHERE created_at >= ${fromUtc} GROUP BY day`),
    rows(sql`SELECT u.province, COUNT(*) AS n FROM users u WHERE u.is_superadmin = 0
      AND NOT EXISTS (SELECT 1 FROM business_members m WHERE m.user_id = u.id) GROUP BY u.province ORDER BY n DESC`),
    rows(sql`SELECT province, COUNT(*) AS n FROM businesses GROUP BY province ORDER BY n DESC`),
    rows(sql`SELECT COALESCE(c.name, 'Sin rubro') AS label, COUNT(*) AS n FROM businesses b LEFT JOIN categories c ON c.id = b.category_id GROUP BY label ORDER BY n DESC`),
    rows(sql`SELECT ${dayAR(sql`created_at`)} AS day,
        SUM(CASE WHEN kind = 'stamps' THEN quantity ELSE 0 END) AS stamps,
        SUM(kind = 'redeem') AS redeemed
      FROM card_events WHERE created_at >= ${fromUtc} GROUP BY day`),
    rows(sql`SELECT
        (SELECT COUNT(*) FROM users u WHERE u.is_superadmin = 0 AND NOT EXISTS (SELECT 1 FROM business_members m WHERE m.user_id = u.id)) AS clients,
        (SELECT COUNT(*) FROM businesses) AS businesses,
        (SELECT COUNT(*) FROM loyalty_cards) AS cards,
        (SELECT COUNT(DISTINCT user_id) FROM push_subscriptions) AS pushUsers,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'trialing') AS trialing,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'active' AND plan = 'basic') AS activeBasic,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'active' AND plan = 'featured') AS activeFeatured,
        (SELECT COUNT(*) FROM subscriptions WHERE status IN ('past_due', 'suspended')) AS problems,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'canceled') AS canceled,
        (SELECT COALESCE(SUM(amount), 0) FROM subscriptions WHERE status = 'active') AS mrr`),
  ]);

  const roleNames: Record<string, string> = { guest: "Visitantes sin cuenta", client: "Clientas", business: "Negocios", admin: "Admin" };
  const deviceNames: Record<string, string> = { mobile: "Celular", desktop: "Computadora", tablet: "Tablet" };
  const stampsData = fill(days, stampsByDay, "stamps");

  return {
    days,
    totals: { visitors: Number(totals?.visitors ?? 0), views: Number(totals?.views ?? 0) },
    visitors: fill(days, visitsByDay, "visitors"),
    views: fill(days, visitsByDay, "views"),
    newClients: fill(days, clientsByDay, "n"),
    newBusinesses: fill(days, businessesByDay, "n"),
    stamps: stampsData,
    redeemed: fill(days, stampsByDay, "redeemed"),
    visitsByProvince: byProvince(visitsByProvince),
    visitsByRole: visitsByRole.map((r) => ({ label: roleNames[String(r.role)] ?? String(r.role), value: Number(r.n) })),
    visitsByDevice: visitsByDevice.map((r) => ({ label: deviceNames[String(r.device)] ?? String(r.device), value: Number(r.n) })),
    topPaths: topPaths.map((r) => ({ label: String(r.path), value: Number(r.n) })),
    referrers: referrers.map((r) => ({ label: String(r.referrer), value: Number(r.n) })),
    clientsByProvince: byProvince(clientsByProvince),
    businessesByProvince: byProvince(businessesByProvince),
    businessesByCategory: businessesByCategory.map((r) => ({ label: String(r.label), value: Number(r.n) })),
    counts: Object.fromEntries(Object.entries(counts ?? {}).map(([k, v]) => [k, Number(v ?? 0)])) as Record<
      "clients" | "businesses" | "cards" | "pushUsers" | "trialing" | "activeBasic" | "activeFeatured" | "problems" | "canceled" | "mrr",
      number
    >,
  };
}
