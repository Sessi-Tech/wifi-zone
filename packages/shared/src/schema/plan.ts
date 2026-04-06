import { pgTable, uuid, text, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import z from "zod";
import { payment } from "./payment";
import { voucher } from "./voucher";

export const plan = pgTable("plan", {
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
  deletedAt: timestamp("deleted_at"),
});

export const planSelectSchema = createSelectSchema(plan).extend({
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
});

export const planInsertSchema = createInsertSchema(plan)
  .omit({
    createdAt: true,
    updatedAt: true,
    deletedAt: true,
  })
  .extend({
    id: z.string().uuid().optional(),
    name: z.string().min(3),
  });

export const planUpdateSchema = createUpdateSchema(plan)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    deletedAt: true,
  })
  .extend({
    name: z.string().min(3).optional(),
  });

export type Plan = z.infer<typeof planSelectSchema>;
export type PlanNew = z.input<typeof planInsertSchema>;
export type PlanUpdate = z.input<typeof planUpdateSchema>;

export const planRelations = relations(plan, ({ many }) => ({
  payments: many(payment),
  vouchers: many(voucher),
}));
