import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import z from "zod";
import { plan } from "./plan.js";
import { voucher } from "./voucher.js";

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
      .references(() => plan.id),
    webhookPayload: text("webhook_payload"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("payments_plan_idx").on(table.planId),
    index("payments_status_idx").on(table.status),
  ]
);

export const paymentLogs = pgTable("payment_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id").references(() => payment.id),
  event: text("event"),
  payload: text("payload"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentSelectSchema = createSelectSchema(payment).extend({
  createdAt: z.coerce.date<Date>(),
  updatedAt: z.coerce.date<Date>(),
});

export const paymentInsertSchema = createInsertSchema(payment)
  .omit({
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    id: z.uuid().optional(),
  });

export const paymentUpdateSchema = createUpdateSchema(payment)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  });

export type Payment = z.infer<typeof paymentSelectSchema>;
export type PaymentNew = z.input<typeof paymentInsertSchema>;
export type PaymentUpdate = z.input<typeof paymentUpdateSchema>;

export const paymentRelations = relations(payment, ({ one, many }) => ({
  plan: one(plan, {
    fields: [payment.planId],
    references: [plan.id],
  }),
  vouchers: many(voucher),
  logs: many(paymentLogs),
}));

export const paymentLogsRelations = relations(paymentLogs, ({ one }) => ({
  payment: one(payment, {
    fields: [paymentLogs.paymentId],
    references: [payment.id],
  }),
}));
