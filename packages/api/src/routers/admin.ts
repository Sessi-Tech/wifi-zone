import { db, adminUser, logs } from "@repo/shared";
import { eq, count, desc, and, ilike } from "drizzle-orm";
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
};