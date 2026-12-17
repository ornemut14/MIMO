import "server-only";
import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { businessMembers, businesses, featuredWaitlist, subscriptions, users } from "@/db/schema";
import { APP_NAME, APP_URL } from "./config";
import { sendMail } from "./mail";
import { applyScheduledPlanChanges } from "./billing";
import { FEATURED_LIMIT } from "./plans";
import { reservesNextFeatured, showsAsFeatured } from "./subscription";
import { fmtDate } from "./utils";

/** Horas que se guarda un lugar liberado (o una reserva por pago pendiente) para el negocio. */
export const FEATURED_OFFER_HOURS = 72;

type SubLike = {
  plan: "basic" | "featured";
  status: "trialing" | "active" | "past_due" | "suspended" | "canceled";
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
};

/**
 * Si el negocio ocupa uno de los 5 lugares del plan Destacado:
 * - con el pago al día (activo o cancelado dentro del mes pagado), o
 * - en prueba todavía vigente (reservó el lugar al elegir el plan).
 */
export function occupiesFeaturedSpot(sub: SubLike | null, now = new Date()) {
  if (!sub || sub.plan !== "featured") return false;
  if (sub.status === "trialing") return !!sub.trialEndsAt && sub.trialEndsAt > now;
  if (sub.status === "past_due") return !!sub.currentPeriodEnd && sub.currentPeriodEnd > now;
  return showsAsFeatured({ ...sub, plan: "featured" }, now);
}

export type FeaturedSnapshot = {
  limit: number;
  occupied: number;
  spotsLeft: number;
  holders: number;
  offers: number;
  /** Negocios que eligieron Destacado para cuando venza su mes pagado (lugar reservado). */
  reserved: number;
  waiting: number;
};

/** Negocios con un lugar reservado para cuando venza su mes pagado como Común. */
async function reservedIds(now: Date) {
  const rows = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.plan, "basic"), eq(subscriptions.nextPlan, "featured")))
    .orderBy(asc(subscriptions.id));
  return {
    ids: new Set(rows.filter((s) => reservesNextFeatured(s, now)).map((s) => s.businessId)),
    // Eligieron Destacado pero su mes pagado ya terminó sin renovarse: pierden la reserva.
    stale: rows.filter((s) => !reservesNextFeatured(s, now) && s.status !== "active"),
  };
}

/** Estado actual de los cupos (sin modificar nada). */
export async function getFeaturedSnapshot(now = new Date()): Promise<FeaturedSnapshot> {
  const featuredSubs = await db.select().from(subscriptions).where(eq(subscriptions.plan, "featured")).orderBy(asc(subscriptions.id));
  const holderIds = new Set<number>();
  for (const sub of featuredSubs) {
    if (holderIds.size >= FEATURED_LIMIT) break;
    if (occupiesFeaturedSpot(sub, now)) holderIds.add(sub.businessId);
  }
  const offers = await db.select().from(featuredWaitlist).where(eq(featuredWaitlist.status, "notified"));
  const offerIds = new Set<number>();
  for (const row of offers) {
    if (holderIds.has(row.businessId)) continue;
    if (row.offerExpiresAt && row.offerExpiresAt > now) offerIds.add(row.businessId);
  }
  const reserved = (await reservedIds(now)).ids;
  const occupied = new Set([...holderIds, ...offerIds, ...reserved]).size;
  const [waiting] = await db.select({ n: count() }).from(featuredWaitlist).where(eq(featuredWaitlist.status, "waiting"));
  return {
    limit: FEATURED_LIMIT,
    occupied,
    spotsLeft: Math.max(0, FEATURED_LIMIT - occupied),
    holders: holderIds.size,
    offers: offerIds.size,
    reserved: reserved.size,
    waiting: Number(waiting?.n ?? 0),
  };
}

export async function getBusinessWaitlist(businessId: number, now = new Date()) {
  const [row] = await db.select().from(featuredWaitlist).where(eq(featuredWaitlist.businessId, businessId)).limit(1);
  if (!row) return null;
  let position: number | null = null;
  if (row.status === "waiting") {
    const rows = await db
      .select({ id: featuredWaitlist.id })
      .from(featuredWaitlist)
      .where(eq(featuredWaitlist.status, "waiting"))
      .orderBy(asc(featuredWaitlist.requestedAt), asc(featuredWaitlist.id));
    const idx = rows.findIndex((r) => r.id === row.id);
    position = idx >= 0 ? idx + 1 : null;
  }
  const offerActive = row.status === "notified" && !!row.offerExpiresAt && row.offerExpiresAt > now;
  return { ...row, position, offerActive };
}

export type FeaturedSyncResult = {
  limit: number;
  occupied: number;
  spotsLeft: number;
  holders: number;
  offers: number;
  reserved: number;
  waiting: number;
  notified: number;
  downgraded: number;
};

/**
 * Pone al día los cupos del plan Destacado:
 * 1) libera los planes vencidos y los pasa a Común,
 * 2) vence ofertas que no se usaron a tiempo,
 * 3) avisa por mail al primero de la lista cuando se libera un lugar.
 */
export async function syncFeaturedQueue(now = new Date()): Promise<FeaturedSyncResult> {
  // Primero, los planes ya pagados cuyo mes anterior terminó pasan a regir.
  await applyScheduledPlanChanges(now);
  const waitRows = await db
    .select()
    .from(featuredWaitlist)
    .orderBy(asc(featuredWaitlist.requestedAt), asc(featuredWaitlist.id));

  // Ofertas vigentes (ya notificadas y dentro del plazo para pagar).
  const liveOfferIds = new Set<number>();
  for (const row of waitRows) {
    if (row.status === "notified" && row.offerExpiresAt && row.offerExpiresAt > now) liveOfferIds.add(row.businessId);
  }

  const featuredSubs = await db.select().from(subscriptions).where(eq(subscriptions.plan, "featured")).orderBy(asc(subscriptions.id));
  const holderIds = new Set<number>();
  const toDowngrade: (typeof featuredSubs)[number][] = [];
  for (const sub of featuredSubs) {
    if (holderIds.size < FEATURED_LIMIT && occupiesFeaturedSpot(sub, now)) holderIds.add(sub.businessId);
    // Si está pagando pero todavía no se acreditó (oferta vigente), se le mantiene el plan hasta el plazo.
    else if (liveOfferIds.has(sub.businessId)) continue;
    else toDowngrade.push(sub);
  }

  // Sin cobro automático: alcanza con pasarlos a Común (el próximo pago lo elige el negocio).
  for (const sub of toDowngrade) {
    await db
      .update(subscriptions)
      .set({ plan: "basic", nextPlan: "basic", planChangesAt: null, updatedAt: now })
      .where(eq(subscriptions.id, sub.id));
  }

  // Reservas para el mes que viene: las vencidas sin pagar se liberan.
  const { ids: reserved, stale } = await reservedIds(now);
  for (const sub of stale) {
    await db.update(subscriptions).set({ nextPlan: "basic", planChangesAt: null, updatedAt: now }).where(eq(subscriptions.id, sub.id));
  }

  // Revisar cada fila de la lista: reclamada, vencida u oferta vigente.
  const activeOffers = new Set<number>();
  for (const row of waitRows) {
    if (holderIds.has(row.businessId) || reserved.has(row.businessId)) {
      if (row.status !== "claimed") {
        await db.update(featuredWaitlist).set({ status: "claimed", updatedAt: now }).where(eq(featuredWaitlist.id, row.id));
      }
      continue;
    }
    if (row.status === "notified") {
      if (!row.offerExpiresAt || row.offerExpiresAt <= now) {
        await db.update(featuredWaitlist).set({ status: "expired", updatedAt: now }).where(eq(featuredWaitlist.id, row.id));
      } else {
        activeOffers.add(row.businessId);
      }
    }
  }

  let occupied = new Set([...holderIds, ...activeOffers, ...reserved]).size;
  let notified = 0;

  while (occupied < FEATURED_LIMIT) {
    const [next] = await db
      .select()
      .from(featuredWaitlist)
      .where(eq(featuredWaitlist.status, "waiting"))
      .orderBy(asc(featuredWaitlist.requestedAt), asc(featuredWaitlist.id))
      .limit(1);
    if (!next) break;
    const offerExpiresAt = new Date(now.getTime() + FEATURED_OFFER_HOURS * 3_600_000);
    const [res] = await db
      .update(featuredWaitlist)
      .set({ status: "notified", notifiedAt: now, offerExpiresAt, updatedAt: now })
      .where(and(eq(featuredWaitlist.id, next.id), eq(featuredWaitlist.status, "waiting")));
    if (!res || res.affectedRows !== 1) break;
    occupied++;
    notified++;
    await notifyFeaturedSpot(next.businessId, offerExpiresAt);
  }

  const [waiting] = await db.select({ n: count() }).from(featuredWaitlist).where(eq(featuredWaitlist.status, "waiting"));
  const offers = new Set([...activeOffers].filter((id) => !holderIds.has(id))).size;
  return {
    limit: FEATURED_LIMIT,
    occupied,
    spotsLeft: Math.max(0, FEATURED_LIMIT - occupied),
    holders: holderIds.size,
    offers,
    reserved: reserved.size,
    waiting: Number(waiting?.n ?? 0),
    notified,
    downgraded: toDowngrade.length,
  };
}

async function joinFeaturedWaitlist(businessId: number, existing: typeof featuredWaitlist.$inferSelect | undefined, now: Date) {
  if (existing && (existing.status === "waiting" || (existing.status === "notified" && existing.offerExpiresAt && existing.offerExpiresAt > now))) {
    return existing;
  }
  if (existing) {
    await db
      .update(featuredWaitlist)
      .set({ status: "waiting", requestedAt: now, notifiedAt: null, offerExpiresAt: null, updatedAt: now })
      .where(eq(featuredWaitlist.id, existing.id));
  } else {
    await db.insert(featuredWaitlist).values({ businessId, status: "waiting", requestedAt: now, updatedAt: now });
  }
}

/** Reserva un lugar por unas horas para que el negocio pague (cuando elige el plan sin débito activo). */
async function reserveSpotForPayment(
  businessId: number,
  existing: typeof featuredWaitlist.$inferSelect | undefined,
  now: Date,
  offerExpiresAt: Date,
) {
  if (existing) {
    await db
      .update(featuredWaitlist)
      .set({ status: "notified", notifiedAt: existing.notifiedAt ?? now, offerExpiresAt, updatedAt: now })
      .where(eq(featuredWaitlist.id, existing.id));
  } else {
    await db.insert(featuredWaitlist).values({
      businessId,
      status: "notified",
      requestedAt: now,
      notifiedAt: now,
      offerExpiresAt,
      updatedAt: now,
    });
  }
}

/**
 * Antes de mandar a pagar un mes de Destacado: le asegura el lugar.
 * - Si ya lo tiene (es Destacado o lo reservó), sigue.
 * - Si hay lugar (o una oferta vigente de la lista), se lo guarda unas horas mientras paga.
 * - Si los 5 están ocupados, lo anota en la lista de prioridad y no se cobra.
 */
export async function prepareFeaturedCheckout(businessId: number): Promise<"ok" | "waitlisted"> {
  const now = new Date();
  await syncFeaturedQueue(now);
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId)).limit(1);
  if (!sub) throw new Error("Sin suscripción");
  if (occupiesFeaturedSpot(sub, now) || reservesNextFeatured(sub, now)) return "ok";
  const [waitRow] = await db.select().from(featuredWaitlist).where(eq(featuredWaitlist.businessId, businessId)).limit(1);
  const hasOffer = waitRow?.status === "notified" && !!waitRow.offerExpiresAt && waitRow.offerExpiresAt > now;
  if (hasOffer) return "ok";
  const snapshot = await getFeaturedSnapshot(now);
  if (snapshot.spotsLeft <= 0) {
    await joinFeaturedWaitlist(businessId, waitRow, now);
    return "waitlisted";
  }
  await reserveSpotForPayment(businessId, waitRow, now, new Date(now.getTime() + FEATURED_OFFER_HOURS * 3_600_000));
  return "ok";
}

/** Anotarse en la lista de prioridad sin pagar (cuando los 5 lugares están ocupados). */
export async function joinWaitlist(businessId: number) {
  const now = new Date();
  const [waitRow] = await db.select().from(featuredWaitlist).where(eq(featuredWaitlist.businessId, businessId)).limit(1);
  await joinFeaturedWaitlist(businessId, waitRow, now);
}

/**
 * El admin pasa un negocio a Destacado en el acto (cortesía o pago por fuera).
 * Si los 5 lugares están ocupados, lo anota en la lista de prioridad.
 */
export async function requestFeaturedPlan(businessId: number): Promise<"featured" | "waitlisted"> {
  const now = new Date();
  await syncFeaturedQueue(now);
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId)).limit(1);
  if (!sub) throw new Error("Sin suscripción");
  if (sub.plan === "featured") {
    await db.update(subscriptions).set({ nextPlan: "featured", planChangesAt: null, updatedAt: now }).where(eq(subscriptions.id, sub.id));
    return "featured";
  }
  const [waitRow] = await db.select().from(featuredWaitlist).where(eq(featuredWaitlist.businessId, businessId)).limit(1);
  const hasOffer = waitRow?.status === "notified" && !!waitRow.offerExpiresAt && waitRow.offerExpiresAt > now;
  const snapshot = await getFeaturedSnapshot(now);
  if (!hasOffer && snapshot.spotsLeft <= 0 && !reservesNextFeatured(sub, now)) {
    await joinFeaturedWaitlist(businessId, waitRow, now);
    return "waitlisted";
  }
  if (!occupiesFeaturedSpot({ ...sub, plan: "featured" }, now) && !hasOffer) {
    await reserveSpotForPayment(businessId, waitRow, now, new Date(now.getTime() + FEATURED_OFFER_HOURS * 3_600_000));
  }
  await db
    .update(subscriptions)
    .set({ plan: "featured", nextPlan: "featured", planChangesAt: null, updatedAt: now })
    .where(eq(subscriptions.id, sub.id));
  await syncFeaturedQueue(now);
  return "featured";
}

/** El admin pasa un negocio a Común en el acto y libera su lugar (si tenía). */
export async function switchToBasicPlan(businessId: number) {
  const now = new Date();
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.businessId, businessId)).limit(1);
  if (!sub) throw new Error("Sin suscripción");
  if (sub.plan === "basic" && sub.nextPlan === "basic") return;
  await db
    .update(subscriptions)
    .set({ plan: "basic", nextPlan: "basic", planChangesAt: null, updatedAt: now })
    .where(eq(subscriptions.id, sub.id));
  await db
    .update(featuredWaitlist)
    .set({ status: "canceled", updatedAt: now })
    .where(and(eq(featuredWaitlist.businessId, businessId), inArray(featuredWaitlist.status, ["waiting", "notified"])));
  await syncFeaturedQueue(now);
}

async function notifyFeaturedSpot(businessId: number, offerExpiresAt: Date) {
  const [biz] = await db.select({ name: businesses.name }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!biz) return;
  const owners = await db
    .select({ name: users.name, email: users.email })
    .from(businessMembers)
    .innerJoin(users, eq(users.id, businessMembers.userId))
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.role, "owner")));
  const safeName = biz.name.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
  for (const owner of owners) {
    await sendMail(
      owner.email,
      `Se liberó un lugar en Destacados del mes · ${APP_NAME}`,
      `¡Se liberó un lugar para ${biz.name}!`,
      `Hola ${owner.name.split(" ")[0]}, tu negocio <b>${safeName}</b> es el próximo en la lista de prioridad del plan Destacado. Se liberó uno de los ${FEATURED_LIMIT} lugares exclusivos del mes. Tenés hasta el <b>${fmtDate(offerExpiresAt)}</b> para activar el plan y abonar; si no lo usás, el lugar pasa al siguiente.`,
      { label: "Activar plan Destacado", url: `${APP_URL}/negocio/suscripcion` },
    );
  }
}

