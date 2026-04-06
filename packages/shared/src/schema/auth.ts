import { relations } from "drizzle-orm";
import { pgTable, text, timestamp, boolean, index, unique, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import z from "zod";
import { voucher } from "./voucher";
import { ROLES } from "../constants";

export const roleEnum = pgEnum("role", ["user", "ADMIN", "SUPER_ADMIN"]);

export const adminUser = pgTable("admin_user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  role: roleEnum("role").default(ROLES.ADMIN).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
  // Required by Better Auth admin plugin
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
});

export const adminUserSelectSchema = createSelectSchema(adminUser).extend({
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const adminUserInsertSchema = createInsertSchema(adminUser).omit({
  createdAt: true,
  updatedAt: true,
});

export type AdminUser = z.infer<typeof adminUserSelectSchema>;
export type AdminUserNew = z.input<typeof adminUserInsertSchema>;

export const logs = pgTable("logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => adminUser.id),
  action: text("action"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => adminUser.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => adminUser.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("account_userId_idx").on(table.userId),
    unique("account_provider_account_unique").on(table.providerId, table.accountId),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const adminUserRelations = relations(adminUser, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  createdVouchers: many(voucher),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(adminUser, {
    fields: [session.userId],
    references: [adminUser.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(adminUser, {
    fields: [account.userId],
    references: [adminUser.id],
  }),
}));
