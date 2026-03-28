import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import z from "zod";
import { clientSession } from "./client-session.js";

export const device = pgTable("devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  macAddress: text("mac_address").notNull().unique(),
  hostname: text("hostname"),
  ipAddress: text("ip_address"),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const deviceSelectSchema = createSelectSchema(device).extend({
  lastSeenAt: z.coerce.date<Date>().nullable(),
  createdAt: z.coerce.date<Date>(),
});

export const deviceInsertSchema = createInsertSchema(device)
  .omit({
    createdAt: true,
  })
  .extend({
    id: z.uuid().optional(),
    macAddress: z.string().min(1),
  });

export const deviceUpdateSchema = createUpdateSchema(device)
  .omit({
    id: true,
    createdAt: true,
  });

export type Device = z.infer<typeof deviceSelectSchema>;
export type DeviceNew = z.input<typeof deviceInsertSchema>;
export type DeviceUpdate = z.input<typeof deviceUpdateSchema>;

export const deviceRelations = relations(device, ({ many }) => ({
  sessions: many(clientSession),
}));
