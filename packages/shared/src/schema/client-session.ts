import { pgTable, uuid, text, integer, timestamp, boolean, pgEnum, index, bigint } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import z from "zod";
import { voucher } from "./voucher";
import { device } from "./device";

export const terminationReasonEnum = pgEnum("termination_reason", [
  "USER_DISCONNECT",
  "TIME_EXPIRED",
  "ADMIN_KILL",
  "NETWORK_LOST",
]);

export const clientSession = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    voucherId: uuid("voucher_id")
      .notNull()
      .references(() => voucher.id, { onDelete: "cascade" }),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => device.id, { onDelete: "cascade" }),
    startTime: timestamp("start_time").notNull().defaultNow(),
    endTime: timestamp("end_time"),
    isActive: boolean("is_active").default(true).notNull(),
    bytesDownloaded: bigint("bytes_downloaded", { mode: "number" }).default(0).notNull(),
    bytesUploaded: bigint("bytes_uploaded", { mode: "number" }).default(0).notNull(),
    ipAddress: text("ip_address"),
    terminationReason: terminationReasonEnum("termination_reason"),
    userAgent: text("user_agent"),
    sessionDuration: integer("session_duration"),
  },
  (table) => [
    index("session_voucher_idx").on(table.voucherId),
    index("session_active_idx").on(table.isActive),
  ]
);

export const clientSessionSelectSchema = createSelectSchema(clientSession).extend({
  startTime: z.coerce.date(),
  endTime: z.coerce.date().nullable(),
});

export const clientSessionInsertSchema = createInsertSchema(clientSession)
  .extend({
    id: z.string().uuid().optional(),
  });

export const clientSessionUpdateSchema = createUpdateSchema(clientSession)
  .omit({
    id: true,
    voucherId: true,
    deviceId: true,
  });

export type ClientSession = z.infer<typeof clientSessionSelectSchema>;
export type ClientSessionNew = z.input<typeof clientSessionInsertSchema>;
export type ClientSessionUpdate = z.input<typeof clientSessionUpdateSchema>;

export const clientSessionRelations = relations(clientSession, ({ one }) => ({
  voucher: one(voucher, {
    fields: [clientSession.voucherId],
    references: [voucher.id],
  }),
  device: one(device, {
    fields: [clientSession.deviceId],
    references: [device.id],
  }),
}));
