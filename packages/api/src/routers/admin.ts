import { adminUser, logs, clientSession, payment, voucher } from "@repo/shared";
import { db } from "@repo/shared/db";

import { eq, count, desc, and, ilike, gte, sql } from "drizzle-orm";

import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

export const adminRouter = {
  /**
   * 👤 CURRENT USER
   */
  me: protectedProcedure.admin.me.handler(async ({ context }) => {
    const user = await db.query.adminUser.findFirst({
      where: eq(adminUser.id, context.session!.user.id),
    });

    if (!user) {
      throw new ORPCError("NOT_FOUND", {
        message: "Utilisateur introuvable",
      });
    }

    return {
      data: user,
      error: null,
    };
  }),

  /**
   * ✏️ UPDATE PROFILE
   */
  updateProfile: protectedProcedure.admin.updateProfile.handler(async ({ context, input }) => {
    const userId = context.session!.user.id;

    const [updated] = await db
      .update(adminUser)
      .set({
        ...input.body,
        updatedAt: new Date(),
      })
      .where(eq(adminUser.id, userId))
      .returning();

    if (!updated) {
      throw new ORPCError("NOT_FOUND", {
        message: "Utilisateur introuvable",
      });
    }

    return { data: updated, error: null };
  }),

  /**
   * 🔍 LIST ADMINS (pagination + filtre)
   */
  listAdmins: protectedProcedure.admin.listAdmins.handler(async ({ input }) => {
    const { page, limit, role, search } = input.query;
    const offset = (page - 1) * limit;

    const filters = [];

    if (role) {
      filters.push(eq(adminUser.role, role));
    }

    if (search) {
      filters.push(ilike(adminUser.name, `%${search}%`));
    }

    const where = filters.length ? and(...filters) : undefined;

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(adminUser)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(adminUser.createdAt)),

      db.select({ total: count() }).from(adminUser).where(where),
    ]);

    return {
      data: {
        items,
        meta: {
          page,
          limit,
          total,
          totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
        },
      },
      error: null,
    };
  }),

  /**
   * 🔍 GET ADMIN BY ID
   */
  getAdminById: protectedProcedure.admin.getAdminById.handler(async ({ input }) => {
    const result = await db.query.adminUser.findFirst({
      where: eq(adminUser.id, input.params.id),
    });

    if (!result) {
      throw new ORPCError("NOT_FOUND", {
        message: "Admin introuvable",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ❌ DELETE ADMIN
   */
  deleteAdmin: protectedProcedure.admin.deleteAdmin.handler(async ({ input, context }) => {
    const currentUserId = context.session!.user.id;

    if (input.params.id === currentUserId) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Impossible de se supprimer soi-même",
      });
    }

    const deleted = await db
      .delete(adminUser)
      .where(eq(adminUser.id, input.params.id))
      .returning();

    if (!deleted.length) {
      throw new ORPCError("NOT_FOUND", {
        message: "Admin introuvable",
      });
    }

    return { data: { success: true }, error: null };
  }),

  /**
   * 📋 LOGS (pagination + filtre)
   */
  getLogs: protectedProcedure.admin.getLogs.handler(async ({ input }) => {
    const { page, limit, adminId } = input.query;
    const offset = (page - 1) * limit;

    const where = adminId ? eq(logs.userId, adminId) : undefined;

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(logs)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(logs.createdAt)),

      db.select({ total: count() }).from(logs).where(where),
    ]);

    return {
      data: {
        items,
        meta: {
          page,
          limit,
          total,
          totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
        },
      },
      error: null,
    };
  }),

  /**
   * 📊 DASHBOARD STATS
   */
  getDashboardStats: protectedProcedure.admin.getDashboardStats.handler(async ({ input }) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      [{ activeSessions }],
      [{ revenueTodayRaw }],
      [{ vouchersSoldToday }],
      recentLogs
    ] = await Promise.all([
      db.select({ activeSessions: count() }).from(clientSession).where(eq(clientSession.isActive, true)),
      db.select({ revenueTodayRaw: sql<number>`COALESCE(SUM(${payment.amount}), 0)` }).from(payment).where(and(eq(payment.status, "COMPLETED"), gte(payment.createdAt, today))),
      db.select({ vouchersSoldToday: count() }).from(voucher).where(gte(voucher.createdAt, today)),
      db.query.logs.findMany({
        limit: 10,
        orderBy: desc(logs.createdAt),
      }),
    ]);

    return {
      data: {
        activeSessions,
        revenueToday: Number(revenueTodayRaw),
        vouchersSoldToday,
        recentLogs: recentLogs.map((log) => ({
          ...log,
          createdAt: log.createdAt ?? null
        })),
      },
      error: null,
    };
  }),
};