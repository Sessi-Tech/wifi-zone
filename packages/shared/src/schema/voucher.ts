import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import z from "zod";
import { payment } from "./payment.js";
import { clientSession } from "./client-session.js";
import { adminUser } from "./auth.js";

export const voucherSourceEnum = pgEnum("voucher_source", [
  "SYSTEM",
  "ADMIN",
]);

export const voucherStatusEnum = pgEnum("voucher_status", [
  "UNUSED",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
]);

export const voucher = pgTable(
  "vouchers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    paymentId: uuid("payment_id").references(() => payment.id),
    source: voucherSourceEnum("source").notNull().default("SYSTEM"),
    durationMinutes: integer("duration_minutes").notNull(),
    remainingTime: integer("remaining_time").notNull(),
    maxConcurrentSessions: integer("max_concurrent_sessions").default(1),
    status: voucherStatusEnum("status").default("UNUSED"),
    firstUsedAt: timestamp("first_used_at"),
    lastUsedAt: timestamp("last_used_at"),
    expiresAt: timestamp("expires_at"),
    mikrotikUserId: text("mikrotik_user_id"),
    createdBy: uuid("created_by").references(() => adminUser.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("voucher_expires_idx").on(table.expiresAt),
    index("voucher_status_idx").on(table.status),
  ]
);

export const voucherSelectSchema = createSelectSchema(voucher).extend({
  firstUsedAt: z.coerce.date<Date>().nullable(),
  lastUsedAt: z.coerce.date<Date>().nullable(),
  expiresAt: z.coerce.date<Date>().nullable(),
  createdAt: z.coerce.date<Date>(),
  updatedAt: z.coerce.date<Date>(),
});

export const voucherInsertSchema = createInsertSchema(voucher)
  .omit({
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    id: z.uuid().optional(),
  });

export const voucherUpdateSchema = createUpdateSchema(voucher)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  });

export type Voucher = z.infer<typeof voucherSelectSchema>;
export type VoucherNew = z.input<typeof voucherInsertSchema>;
export type VoucherUpdate = z.input<typeof voucherUpdateSchema>;

export const voucherRelations = relations(voucher, ({ one, many }) => ({
  payment: one(payment, {
    fields: [voucher.paymentId],
    references: [payment.id],
  }),
  createdByAdmin: one(adminUser, {
    fields: [voucher.createdBy],
    references: [adminUser.id],
  }),
  sessions: many(clientSession),
}));
