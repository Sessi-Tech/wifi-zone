import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import z from "zod";
import { payment } from "./payment";
import { clientSession } from "./client-session";
import { adminUser } from "./auth";
import { VOUCHER_SOURCE, VOUCHER_STATUS } from "../constants";

export const voucherSourceEnum = pgEnum("voucher_source", ["SYSTEM", "ADMIN"]);

export const voucherStatusEnum = pgEnum("voucher_status", ["UNUSED", "ACTIVE", "PAUSED", "EXPIRED"]);

export const voucher = pgTable(
  "voucher",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    paymentId: uuid("payment_id").references(() => payment.id, { onDelete: "set null" }),
    source: voucherSourceEnum("source").notNull().default(VOUCHER_SOURCE.SYSTEM),
    durationMinutes: integer("duration_minutes").notNull(),
    remainingTime: integer("remaining_time").notNull(),
    maxConcurrentSessions: integer("max_concurrent_sessions").default(1),
    status: voucherStatusEnum("status").default(VOUCHER_STATUS.UNUSED).notNull(),
    firstUsedAt: timestamp("first_used_at"),
    lastUsedAt: timestamp("last_used_at"),
    expiresAt: timestamp("expires_at"),
    mikrotikUserId: text("mikrotik_user_id"),
    createdBy: text("created_by").references(() => adminUser.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("voucher_expires_idx").on(table.expiresAt),
    index("voucher_status_idx").on(table.status),
  ]
);

export const voucherSelectSchema = createSelectSchema(voucher).extend({
  firstUsedAt: z.coerce.date().nullable(),
  lastUsedAt: z.coerce.date().nullable(),
  expiresAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const voucherInsertSchema = createInsertSchema(voucher)
  .omit({
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    id: z.string().uuid().optional(),
    username: z.string().min(4),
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
