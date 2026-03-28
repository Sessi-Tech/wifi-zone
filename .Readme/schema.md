import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  boolean,
  pgEnum,
  uniqueIndex,
  index,
  bigint,
} from "drizzle-orm/pg-core";

// ───────────────── ENUMS ─────────────────

export const paymentStatusEnum = pgEnum("payment_status", [
  "PENDING",
  "COMPLETED",
  "FAILED",
  "REFUNDED",
]);

export const paymentProviderEnum = pgEnum("payment_provider", [
  "MTN_MOMO",
  "MOOV_MONEY",
  "WAVE",
  "MANUAL",
]);

export const voucherSourceEnum = pgEnum("voucher_source", [
  "SYSTEM",
  "ADMIN",
]);

export const terminationReasonEnum = pgEnum("termination_reason", [
  "USER_DISCONNECT",
  "TIME_EXPIRED",
  "ADMIN_KILL",
  "NETWORK_LOST",
]);

export const adminRoleEnum = pgEnum("admin_role", [
  "ADMIN",
  "SUPER_ADMIN",
]);

export const voucherStatusEnum = pgEnum("voucher_status", [
  "UNUSED",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
]);


// ───────────────── ADMIN ─────────────────

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: adminRoleEnum("role").default("ADMIN"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ───────────────── ADMIN LOG ─────────────────

export const adminLogs = pgTable("admin_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").references(() => adminUsers.id),
  action: text("action"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ───────────────── PLAN ─────────────────

export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").notNull(),
  price: integer("price").notNull(),
  maxConcurrentSessions: integer("max_concurrent_sessions").notNull().default(1),
  dataLimitMB: integer("data_limit_mb"),
  validityDays: integer("validity_days"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ───────────────── PAYMENT ─────────────────

export const payment = pgTable(
  "payment",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    reference: text("reference").notNull().unique(),
    externalId: text("external_id"),

    idempotencyKey: text("idempotency_key").notNull().unique(),

    status: paymentStatusEnum("status").notNull().default("PENDING"),
    provider: paymentProviderEnum("provider").notNull(),

    amount: integer("amount").notNull(),
    phoneNumber: text("phone_number").notNull(),

    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id),

    webhookPayload: text("webhook_payload"),

    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => ({
    planIdx: index("payments_plan_idx").on(table.planId),
    statusIdx: index("payments_status_idx").on(table.status),
  })
);

export const paymentLogs = pgTable("payment_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id").references(() => payments.id),
  event: text("event"),
  payload: text("payload"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ───────────────── VOUCHER ─────────────────

export const vouchers = pgTable(
  "vouchers",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),

    paymentId: uuid("payment_id")
  .references(() => payments.id),

    source: voucherSourceEnum("source")
  .notNull()
  .default("SYSTEM"),

    durationMinutes: integer("duration_minutes").notNull(),

    remainingTime: integer("remaining_time").notNull(),
    maxConcurrentSessions: integer("max_concurrent_sessions").default(1),

    status: voucherStatusEnum("status").default("UNUSED"),

    firstUsedAt: timestamp("first_used_at"),
    lastUsedAt: timestamp("last_used_at"),

    expiresAt: timestamp("expires_at"),

    mikrotikUserId: text("mikrotik_user_id"),
    createdBy: uuid("created_by")
  .references(() => adminUsers.id),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => ({
    expiresIdx: index("voucher_expires_idx").on(table.expiresAt),
    statusIdx: index("voucher_status_idx").on(table.status),
  })
);

// ───────────────── DEVICE ─────────────────

export const devices = pgTable("devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  macAddress: text("mac_address").notNull().unique(),
  hostname: text("hostname"),
  ipAddress: text("ip_address"),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ───────────────── SESSION ─────────────────

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    voucherId: uuid("voucher_id")
      .notNull()
      .references(() => vouchers.id, { onDelete: "cascade" }),

    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id),

    startTime: timestamp("start_time").defaultNow(),
    endTime: timestamp("end_time"),

    isActive: boolean("is_active").default(true),

    bytesDownloaded: bigint("bytes_downloaded", { mode: "number" }).default(0),
    bytesUploaded: bigint("bytes_uploaded", { mode: "number" }).default(0),

    ipAddress: text("ip_address"),
    terminationReason: terminationReasonEnum("termination_reason"),

    userAgent: text("user_agent"),

    sessionDuration: integer("session_duration"),
  },
  (table) => ({
    voucherIdx: index("session_voucher_idx").on(table.voucherId),
    activeIdx: index("session_active_idx").on(table.isActive),
  })
);

