import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  datetime,
  mysqlEnum,
  decimal,
  double,
  uniqueIndex,
  index,
  primaryKey,
  json,
} from "drizzle-orm/mysql-core";
import { relations, sql } from "drizzle-orm";

const now = () => sql`CURRENT_TIMESTAMP`;

// ---------------------------------------------------------------------------
// Usuarios y sesiones
// ---------------------------------------------------------------------------

/** Toda persona tiene una cuenta y una billetera. Si además es miembro de un
 * negocio, accede también al panel de ese negocio. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 190 }).notNull().unique(),
  phone: varchar("phone", { length: 40 }),
  /** Provincia donde está ubicado el cliente (slug de lib/provinces). */
  province: varchar("province", { length: 60 }),
  passwordHash: varchar("password_hash", { length: 100 }).notNull(),
  /** Código fijo y único del QR personal. No contiene datos personales. */
  qrCode: varchar("qr_code", { length: 16 }).notNull().unique(),
  isSuperadmin: boolean("is_superadmin").notNull().default(false),
  emailVerifiedAt: datetime("email_verified_at"),
  createdAt: datetime("created_at").notNull().default(now()),
});

export const sessions = mysqlTable(
  "sessions",
  {
    /** SHA-256 del token que viaja en la cookie. */
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: datetime("expires_at").notNull(),
    /** Navegador y dispositivo, para la lista "Dispositivos conectados". */
    userAgent: varchar("user_agent", { length: 200 }),
    lastSeenAt: datetime("last_seen_at"),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const authTokens = mysqlTable(
  "auth_tokens",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", ["verify_email", "reset_password"]).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: datetime("expires_at").notNull(),
    usedAt: datetime("used_at"),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [index("auth_tokens_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Negocios
// ---------------------------------------------------------------------------

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 60 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  sort: int("sort").notNull().default(0),
});

export const businesses = mysqlTable("businesses", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  categoryId: int("category_id").references(() => categories.id),
  description: text("description"),
  logoPath: varchar("logo_path", { length: 200 }),
  primaryColor: varchar("primary_color", { length: 7 }).notNull().default("#7c3aed"),
  address: varchar("address", { length: 200 }),
  /** Provincia del negocio (slug de lib/provinces). */
  province: varchar("province", { length: 60 }),
  /** Ciudad o localidad (nombre oficial de Georef, el servicio de datos del Estado). */
  city: varchar("city", { length: 120 }),
  /**
   * Ubicación para ordenar por distancia en «Cerca mío». Es la del local si el dueño
   * tocó «usar mi ubicación»; si no, el centro de su ciudad.
   */
  lat: double("lat"),
  lng: double("lng"),
  phone: varchar("phone", { length: 40 }),
  instagram: varchar("instagram", { length: 80 }),
  /** Si aparece en "Explorar negocios" de la billetera. */
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: datetime("created_at").notNull().default(now()),
});

export const businessMembers = mysqlTable(
  "business_members",
  {
    businessId: int("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: mysqlEnum("role", ["owner", "staff"]).notNull().default("staff"),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [primaryKey({ columns: [t.businessId, t.userId] }), index("bm_user_idx").on(t.userId)],
);

/** Clientes asociados a cada negocio (se crea al sumarse a un programa o al
 * recibir el primer sello). */
export const businessCustomers = mysqlTable(
  "business_customers",
  {
    businessId: int("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    notes: text("notes"),
    joinedAt: datetime("joined_at").notNull().default(now()),
    lastVisitAt: datetime("last_visit_at"),
  },
  (t) => [primaryKey({ columns: [t.businessId, t.userId] }), index("bc_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Suscripción (una sola, la paga cada negocio)
// ---------------------------------------------------------------------------

export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("business_id")
    .notNull()
    .unique()
    .references(() => businesses.id, { onDelete: "cascade" }),
  status: mysqlEnum("status", ["trialing", "active", "past_due", "suspended", "canceled"])
    .notNull()
    .default("trialing"),
  trialEndsAt: datetime("trial_ends_at"),
  currentPeriodEnd: datetime("current_period_end"),
  /** Sin uso desde que no hay débito automático (quedaba la referencia del preapproval de Mercado Pago). */
  providerRef: varchar("provider_ref", { length: 120 }),
  /**
   * Plan del mes pagado: "basic" (común) o "featured" (destacado exclusivo, cupo máximo de 5 por mes por localidad/provincia).
   * Rige hasta que vence ese mes; si ya renovó con otro plan, en `planChangesAt` pasa a ser `nextPlan`.
   */
  plan: mysqlEnum("plan", ["basic", "featured"]).notNull().default("basic"),
  /** Plan ya pagado para el mes siguiente (si renovó antes de que venza el actual). */
  nextPlan: mysqlEnum("next_plan", ["basic", "featured"]).notNull().default("basic"),
  /** Cuándo pasa a regir `nextPlan` (el vencimiento del mes que estaba corriendo al renovar). */
  planChangesAt: datetime("plan_changes_at"),
  /** Monto del último pago. */
  amount: decimal("amount", { precision: 12, scale: 2 }),
  updatedAt: datetime("updated_at").notNull().default(now()),
});

/** Lista de prioridad para el plan Destacado: los cupos son limitados (5 por mes)
 * y, cuando se libera uno, se avisa al primero de la lista para que active y pague. */
export const featuredWaitlist = mysqlTable(
  "featured_waitlist",
  {
    id: int("id").autoincrement().primaryKey(),
    businessId: int("business_id")
      .notNull()
      .unique()
      .references(() => businesses.id, { onDelete: "cascade" }),
    status: mysqlEnum("status", ["waiting", "notified", "claimed", "expired", "canceled"]).notNull().default("waiting"),
    requestedAt: datetime("requested_at").notNull().default(now()),
    notifiedAt: datetime("notified_at"),
    /** Hasta cuándo se le guarda el lugar liberado para que pague. */
    offerExpiresAt: datetime("offer_expires_at"),
    updatedAt: datetime("updated_at").notNull().default(now()),
  },
  (t) => [index("featured_waitlist_status_idx").on(t.status, t.requestedAt)],
);

export const payments = mysqlTable("payments", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["approved", "pending", "rejected", "refunded"]).notNull(),
  provider: varchar("provider", { length: 30 }).notNull(),
  /** Id del pago en el proveedor: evita procesar dos veces el mismo aviso. */
  providerRef: varchar("provider_ref", { length: 120 }).unique(),
  periodEnd: datetime("period_end"),
  note: varchar("note", { length: 200 }),
  createdAt: datetime("created_at").notNull().default(now()),
});

export const settings = mysqlTable("settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: varchar("value", { length: 500 }).notNull(),
});

// ---------------------------------------------------------------------------
// Fidelización
// ---------------------------------------------------------------------------

export const STAMP_ICONS = ["star", "heart", "scissors", "nail", "sparkle", "crown", "coffee", "check"] as const;
export const REWARD_TYPES = [
  "percent",
  "fixed",
  "free_service",
  "gift",
  "extra_service",
  "custom",
] as const;

export const programs = mysqlTable(
  "loyalty_programs",
  {
    id: int("id").autoincrement().primaryKey(),
    businessId: int("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    description: varchar("description", { length: 300 }),
    totalStamps: int("total_stamps").notNull(),
    stampIcon: mysqlEnum("stamp_icon", STAMP_ICONS).notNull().default("star"),
    bgColor: varchar("bg_color", { length: 7 }).notNull().default("#1f1147"),
    fgColor: varchar("fg_color", { length: 7 }).notNull().default("#ffffff"),
    accentColor: varchar("accent_color", { length: 7 }).notNull().default("#f5b942"),
    terms: text("terms"),
    /** Días de validez de cada tarjeta desde que se crea. Null = no vence. */
    cardValidityDays: int("card_validity_days"),
    status: mysqlEnum("status", ["active", "paused", "ended"]).notNull().default("active"),
    /** Si los clientes pueden sumarse solos desde la página del negocio. */
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [index("programs_business_idx").on(t.businessId)],
);

/** Hitos de premio de un programa: "al llegar a N sellos, X". */
export const programRewards = mysqlTable(
  "program_rewards",
  {
    id: int("id").autoincrement().primaryKey(),
    programId: int("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    stampsRequired: int("stamps_required").notNull(),
    type: mysqlEnum("type", REWARD_TYPES).notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    /** Porcentaje o importe, según el tipo. */
    value: decimal("value", { precision: 12, scale: 2 }),
    /** Los hitos se archivan en vez de borrarse, para no romper el historial. */
    archived: boolean("archived").notNull().default(false),
  },
  (t) => [index("rewards_program_idx").on(t.programId)],
);

/** Tarjeta de un cliente en un programa. Cada ciclo completo es una tarjeta. */
export const cards = mysqlTable(
  "loyalty_cards",
  {
    id: int("id").autoincrement().primaryKey(),
    programId: int("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    businessId: int("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cycle: int("cycle").notNull().default(1),
    stamps: int("stamps").notNull().default(0),
    /** Copia de la cantidad de sellos del programa al crear la tarjeta. */
    totalStamps: int("total_stamps").notNull(),
    status: mysqlEnum("status", ["active", "completed", "expired"]).notNull().default("active"),
    /** "programId:userId" mientras está activa, null si no: garantiza una sola
     * tarjeta activa por cliente y programa (índice único). */
    activeKey: varchar("active_key", { length: 40 }),
    previousCardId: int("previous_card_id"),
    startedAt: datetime("started_at").notNull().default(now()),
    completedAt: datetime("completed_at"),
    expiresAt: datetime("expires_at"),
  },
  (t) => [
    uniqueIndex("cards_active_key_uq").on(t.activeKey),
    index("cards_user_idx").on(t.userId),
    index("cards_business_idx").on(t.businessId),
  ],
);

/** Premio ganado en una tarjeta concreta (desbloqueado â†’ entregado). */
export const cardRewards = mysqlTable(
  "card_rewards",
  {
    id: int("id").autoincrement().primaryKey(),
    cardId: int("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    rewardId: int("reward_id")
      .notNull()
      .references(() => programRewards.id),
    businessId: int("business_id").notNull(),
    userId: int("user_id").notNull(),
    /** Copia del premio al desbloquearlo, por si el negocio lo edita después. */
    title: varchar("title", { length: 120 }).notNull(),
    stampsRequired: int("stamps_required").notNull(),
    status: mysqlEnum("status", ["unlocked", "redeemed"]).notNull().default("unlocked"),
    unlockedAt: datetime("unlocked_at").notNull().default(now()),
    redeemedAt: datetime("redeemed_at"),
    redeemedBy: int("redeemed_by"),
  },
  (t) => [
    uniqueIndex("card_rewards_uq").on(t.cardId, t.rewardId),
    index("card_rewards_user_idx").on(t.userId),
    index("card_rewards_business_idx").on(t.businessId, t.status),
  ],
);

/** Historial auditable: cada carga de sellos, ajuste y canje. */
export const cardEvents = mysqlTable(
  "card_events",
  {
    id: int("id").autoincrement().primaryKey(),
    cardId: int("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    businessId: int("business_id").notNull(),
    userId: int("user_id").notNull(),
    /** Quién hizo la operación (la cuenta del negocio). */
    actorId: int("actor_id").notNull(),
    kind: mysqlEnum("kind", ["stamps", "adjust", "redeem", "completed", "renewed", "joined"]).notNull(),
    quantity: int("quantity").notNull().default(0),
    note: varchar("note", { length: 200 }),
    /** Evita cargar dos veces lo mismo si se toca "Guardar" dos veces. */
    requestId: varchar("request_id", { length: 64 }).unique(),
    meta: json("meta"),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [
    index("events_card_idx").on(t.cardId),
    index("events_business_idx").on(t.businessId, t.createdAt),
    index("events_user_idx").on(t.userId),
  ],
);

// ---------------------------------------------------------------------------
// Notificaciones push
// ---------------------------------------------------------------------------

/** Cada dispositivo (celular, compu) donde la persona activó los avisos. */
export const pushSubscriptions = mysqlTable(
  "push_subscriptions",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: varchar("endpoint", { length: 600 }).notNull(),
    p256dh: varchar("p256dh", { length: 200 }).notNull(),
    auth: varchar("auth", { length: 100 }).notNull(),
    userAgent: varchar("user_agent", { length: 200 }),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [uniqueIndex("push_endpoint_idx").on(t.endpoint), index("push_user_idx").on(t.userId)],
);

/**
 * Recordatorio automático de cada negocio: "pasaron N días desde tu última visita".
 * El dueño elige un mensaje sugerido para su rubro (o lo escribe) y cada cuánto se manda.
 */
export const businessReminders = mysqlTable("business_reminders", {
  businessId: int("business_id")
    .primaryKey()
    .references(() => businesses.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  /** Clave del mensaje sugerido elegido (lib/reminders), o "custom". */
  templateKey: varchar("template_key", { length: 60 }).notNull(),
  title: varchar("title", { length: 60 }).notNull(),
  body: varchar("body", { length: 180 }).notNull(),
  intervalDays: int("interval_days").notNull().default(30),
  updatedAt: datetime("updated_at").notNull().default(now()),
});

/** Registro de avisos enviados: evita repetir y sirve para las estadísticas. */
export const notificationLog = mysqlTable(
  "notification_log",
  {
    id: int("id").autoincrement().primaryKey(),
    businessId: int("business_id").references(() => businesses.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: mysqlEnum("kind", ["reminder", "stamps", "reward", "test", "renewal"]).notNull(),
    /** Evita mandar dos veces el mismo recordatorio (negocio:cliente:visita:número). */
    dedupeKey: varchar("dedupe_key", { length: 120 }).unique(),
    delivered: int("delivered").notNull().default(0),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [index("notif_user_idx").on(t.userId, t.businessId), index("notif_created_idx").on(t.createdAt)],
);

// ---------------------------------------------------------------------------
// Monitoreo y estadísticas (panel del admin)
// ---------------------------------------------------------------------------

/** Errores del servidor (los registra instrumentation.ts y lib/monitor). */
export const errorLogs = mysqlTable(
  "error_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    source: varchar("source", { length: 40 }).notNull(),
    message: varchar("message", { length: 500 }).notNull(),
    digest: varchar("digest", { length: 64 }),
    path: varchar("path", { length: 300 }),
    method: varchar("method", { length: 10 }),
    stack: text("stack"),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [index("errors_created_idx").on(t.createdAt)],
);

/** Visitas a páginas (sin datos personales: el visitante es un código al azar). */
export const pageViews = mysqlTable(
  "page_views",
  {
    id: int("id").autoincrement().primaryKey(),
    day: varchar("day", { length: 10 }).notNull(),
    visitorId: varchar("visitor_id", { length: 32 }).notNull(),
    userId: int("user_id"),
    role: mysqlEnum("role", ["guest", "client", "business", "admin"]).notNull(),
    path: varchar("path", { length: 200 }).notNull(),
    province: varchar("province", { length: 60 }),
    device: mysqlEnum("device", ["mobile", "desktop", "tablet"]).notNull(),
    referrer: varchar("referrer", { length: 120 }),
    createdAt: datetime("created_at").notNull().default(now()),
  },
  (t) => [index("views_day_idx").on(t.day), index("views_created_idx").on(t.createdAt)],
);

// ---------------------------------------------------------------------------
// Relaciones (para db.query)
// ---------------------------------------------------------------------------

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  category: one(categories, { fields: [businesses.categoryId], references: [categories.id] }),
  programs: many(programs),
  subscription: one(subscriptions, { fields: [businesses.id], references: [subscriptions.businessId] }),
}));

export const programsRelations = relations(programs, ({ one, many }) => ({
  business: one(businesses, { fields: [programs.businessId], references: [businesses.id] }),
  rewards: many(programRewards),
  cards: many(cards),
}));

export const programRewardsRelations = relations(programRewards, ({ one }) => ({
  program: one(programs, { fields: [programRewards.programId], references: [programs.id] }),
}));

export const cardsRelations = relations(cards, ({ one, many }) => ({
  program: one(programs, { fields: [cards.programId], references: [programs.id] }),
  business: one(businesses, { fields: [cards.businessId], references: [businesses.id] }),
  user: one(users, { fields: [cards.userId], references: [users.id] }),
  rewards: many(cardRewards),
}));

export const cardRewardsRelations = relations(cardRewards, ({ one }) => ({
  card: one(cards, { fields: [cardRewards.cardId], references: [cards.id] }),
}));
