import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { businessCustomers, cardEvents, cardRewards, cards, programRewards, programs } from "@/db/schema";
import { planStamps } from "./stamps";
import { notifyUser } from "./realtime";
import { addDays } from "./utils";

export class LoyaltyError extends Error {}

const activeKey = (programId: number, userId: number) => `${programId}:${userId}`;

async function ensureCustomer(tx: Tx, businessId: number, userId: number, visit = false) {
  await tx
    .insert(businessCustomers)
    .values({ businessId, userId, lastVisitAt: visit ? new Date() : null })
    .onDuplicateKeyUpdate({
      set: visit ? { lastVisitAt: new Date() } : { businessId: sql`business_id` },
    });
}

async function createCard(
  tx: Tx,
  program: typeof programs.$inferSelect,
  userId: number,
  cycle: number,
  previousCardId: number | null,
) {
  const [res] = await tx.insert(cards).values({
    programId: program.id,
    businessId: program.businessId,
    userId,
    cycle,
    totalStamps: program.totalStamps,
    activeKey: activeKey(program.id, userId),
    previousCardId,
    expiresAt: program.cardValidityDays ? addDays(new Date(), program.cardValidityDays) : null,
  });
  const [card] = await tx.select().from(cards).where(eq(cards.id, res.insertId)).for("update");
  return card;
}

/** Tarjeta activa del cliente en el programa (la crea si no existe o venció). Bloquea la fila. */
async function lockActiveCard(tx: Tx, program: typeof programs.$inferSelect, userId: number, actorId: number) {
  const [card] = await tx
    .select()
    .from(cards)
    .where(eq(cards.activeKey, activeKey(program.id, userId)))
    .for("update");

  if (card && card.expiresAt && card.expiresAt < new Date()) {
    await tx.update(cards).set({ status: "expired", activeKey: null }).where(eq(cards.id, card.id));
    const next = await createCard(tx, program, userId, card.cycle + 1, card.id);
    await tx.insert(cardEvents).values({
      cardId: next.id, businessId: program.businessId, userId, actorId, kind: "renewed",
      note: "La tarjeta anterior venció",
    });
    return { card: next, created: true };
  }
  if (card) return { card, created: false };

  const [last] = await tx
    .select({ id: cards.id, cycle: cards.cycle })
    .from(cards)
    .where(and(eq(cards.programId, program.id), eq(cards.userId, userId)))
    .orderBy(sql`${cards.cycle} desc`)
    .limit(1);
  const created = await createCard(tx, program, userId, (last?.cycle ?? 0) + 1, last?.id ?? null);
  return { card: created, created: true };
}

async function getProgram(tx: Tx, programId: number, businessId: number) {
  const [program] = await tx
    .select()
    .from(programs)
    .where(and(eq(programs.id, programId), eq(programs.businessId, businessId)));
  if (!program) throw new LoyaltyError("El programa no existe.");
  return program;
}

export type AddStampsResult = {
  cardId: number;
  stamps: number;
  totalStamps: number;
  unlocked: string[];
  completedCycles: number;
  duplicate: boolean;
};

/**
 * Carga sellos a un cliente. Todo ocurre en una transacción: si algo falla, no queda nada a medias.
 * `requestId` (generado en la pantalla) evita cargar dos veces si se toca "Guardar" de nuevo.
 */
export async function addStamps(input: {
  businessId: number;
  programId: number;
  clientUserId: number;
  actorId: number;
  quantity: number;
  requestId: string;
  note?: string;
}): Promise<AddStampsResult> {
  const { businessId, programId, clientUserId, actorId, quantity, requestId } = input;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100)
    throw new LoyaltyError("La cantidad de sellos debe estar entre 1 y 100.");

  const existing = await db.select().from(cardEvents).where(eq(cardEvents.requestId, requestId)).limit(1);
  if (existing.length) {
    const [card] = await db.select().from(cards).where(eq(cards.id, existing[0].cardId));
    return { cardId: card.id, stamps: card.stamps, totalStamps: card.totalStamps, unlocked: [], completedCycles: 0, duplicate: true };
  }

  const result = await db.transaction(async (tx) => {
    const program = await getProgram(tx, programId, businessId);
    if (program.status !== "active") throw new LoyaltyError("El programa está pausado o finalizado.");

    const milestones = await tx
      .select()
      .from(programRewards)
      .where(and(eq(programRewards.programId, program.id), eq(programRewards.archived, false)));

    await ensureCustomer(tx, businessId, clientUserId, true);
    let { card } = await lockActiveCard(tx, program, clientUserId, actorId);

    const cycles = planStamps(card.stamps, card.totalStamps, quantity, milestones);
    const unlockedTitles: string[] = [];
    let completedCycles = 0;

    for (let i = 0; i < cycles.length; i++) {
      const c = cycles[i];
      await tx
        .update(cards)
        .set(c.completed ? { stamps: c.stamps, status: "completed", activeKey: null, completedAt: new Date() } : { stamps: c.stamps })
        .where(eq(cards.id, card.id));

      await tx.insert(cardEvents).values({
        cardId: card.id, businessId, userId: clientUserId, actorId, kind: "stamps",
        quantity: c.added, note: input.note?.slice(0, 200) || null,
        requestId: i === 0 ? requestId : null,
        meta: { requested: quantity },
      });

      for (const id of c.unlocked) {
        const r = milestones.find((m) => m.id === id)!;
        await tx.insert(cardRewards).values({
          cardId: card.id, rewardId: r.id, businessId, userId: clientUserId,
          title: r.title, stampsRequired: r.stampsRequired,
        });
        unlockedTitles.push(r.title);
      }

      if (c.completed) {
        completedCycles++;
        await tx.insert(cardEvents).values({
          cardId: card.id, businessId, userId: clientUserId, actorId, kind: "completed", quantity: 0,
        });
        // Arranca la tarjeta siguiente; la llena queda en el historial con sus premios.
        card = await createCard(tx, program, clientUserId, card.cycle + 1, card.id);
        await tx.insert(cardEvents).values({
          cardId: card.id, businessId, userId: clientUserId, actorId, kind: "renewed", quantity: 0,
        });
      }
    }

    const [fresh] = await tx.select().from(cards).where(eq(cards.id, card.id));
    return {
      cardId: fresh.id, stamps: fresh.stamps, totalStamps: fresh.totalStamps,
      unlocked: unlockedTitles, completedCycles, duplicate: false,
    };
  });

  notifyUser(clientUserId, {
    type: "card-updated",
    message: result.unlocked.length
      ? `¡Ganaste un premio: ${result.unlocked.join(", ")}!`
      : `Sumaste ${quantity} ${quantity === 1 ? "sello" : "sellos"}`,
  });
  return result;
}

/** El negocio entrega un premio desbloqueado. No se puede entregar dos veces. */
export async function redeemReward(input: { businessId: number; cardRewardId: number; actorId: number }) {
  const { businessId, cardRewardId, actorId } = input;
  const userId = await db.transaction(async (tx) => {
    const [cr] = await tx
      .select()
      .from(cardRewards)
      .where(and(eq(cardRewards.id, cardRewardId), eq(cardRewards.businessId, businessId)))
      .for("update");
    if (!cr) throw new LoyaltyError("El premio no existe.");
    if (cr.status === "redeemed") throw new LoyaltyError("Ese premio ya fue entregado.");
    await tx
      .update(cardRewards)
      .set({ status: "redeemed", redeemedAt: new Date(), redeemedBy: actorId })
      .where(eq(cardRewards.id, cr.id));
    await tx.insert(cardEvents).values({
      cardId: cr.cardId, businessId, userId: cr.userId, actorId, kind: "redeem", note: cr.title.slice(0, 200),
    });
    return cr.userId;
  });
  notifyUser(userId, { type: "card-updated", message: "Se registró la entrega de tu premio" });
}

/** El cliente se suma a un programa (sin sellos: los sellos los carga el negocio). */
export async function joinProgram(programId: number, userId: number) {
  return db.transaction(async (tx) => {
    const [program] = await tx.select().from(programs).where(eq(programs.id, programId));
    if (!program || program.status !== "active" || !program.isPublic)
      throw new LoyaltyError("Este programa no está disponible.");
    await ensureCustomer(tx, program.businessId, userId);
    const { card, created } = await lockActiveCard(tx, program, userId, userId);
    if (created)
      await tx.insert(cardEvents).values({
        cardId: card.id, businessId: program.businessId, userId, actorId: userId, kind: "joined",
      });
    return card;
  });
}

/** Tarjetas de un cliente con su programa, negocio y premios. Para la billetera y el panel. */
export async function getCardsForUser(userId: number, opts: { businessId?: number; includeHistory?: boolean } = {}) {
  const rows = await db.query.cards.findMany({
    where: (c, { and, eq, or, inArray }) =>
      and(
        eq(c.userId, userId),
        opts.businessId ? eq(c.businessId, opts.businessId) : undefined,
        opts.includeHistory ? undefined : or(eq(c.status, "active"), inArray(c.id, pendingRewardCardIds(userId))),
      ),
    orderBy: (c, { desc }) => [desc(c.startedAt)],
  });
  if (!rows.length) return [];

  const programIds = [...new Set(rows.map((r) => r.programId))];
  const cardIds = rows.map((r) => r.id);
  const [progs, milestones, won] = await Promise.all([
    db.query.programs.findMany({
      where: (p, { inArray }) => inArray(p.id, programIds),
      with: { business: true },
    }),
    db.select().from(programRewards).where(and(inArray(programRewards.programId, programIds), eq(programRewards.archived, false))),
    db.select().from(cardRewards).where(inArray(cardRewards.cardId, cardIds)),
  ]);

  return rows.map((card) => {
    const program = progs.find((p) => p.id === card.programId)!;
    return {
      card,
      program,
      business: program.business,
      milestones: milestones.filter((m) => m.programId === card.programId).sort((a, b) => a.stampsRequired - b.stampsRequired),
      rewards: won.filter((w) => w.cardId === card.id),
    };
  });
}

/** Subconsulta: tarjetas completadas que todavía tienen premios sin entregar. */
function pendingRewardCardIds(userId: number) {
  return db
    .select({ id: cardRewards.cardId })
    .from(cardRewards)
    .where(and(eq(cardRewards.userId, userId), eq(cardRewards.status, "unlocked")));
}

export type CardView = Awaited<ReturnType<typeof getCardsForUser>>[number];
