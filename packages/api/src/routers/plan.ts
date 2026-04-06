import { plan } from "@repo/shared";
import { db } from "@repo/shared/db";

import { eq, and, isNull, count, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

// ─── Helpers ───────────────────────────────────────────────────────────────

const notDeleted = isNull(plan.deletedAt);

const byId = (id: string) => and(eq(plan.id, id), notDeleted);

/**
 * 🔍 Récupérer un plan ou lever une erreur
 */
async function getPlanOrThrow(id: string) {
  const result = await db.query.plan.findFirst({
    where: byId(id),
  });

  if (!result) {
    throw new ORPCError("NOT_FOUND", {
      message: "Ce plan n'existe pas.",
    });
  }

  return result;
}

/**
 * 🧠 Validation métier
 */
function validatePlanInput(input: any) {
  if (input.price !== undefined && input.price <= 0) {
    throw new ORPCError("BAD_REQUEST", {
      message: "Le prix doit être supérieur à 0.",
    });
  }

  if (input.durationMinutes !== undefined && input.durationMinutes <= 0) {
    throw new ORPCError("BAD_REQUEST", {
      message: "La durée doit être supérieure à 0.",
    });
  }

  if (
    input.maxConcurrentSessions !== undefined &&
    input.maxConcurrentSessions <= 0
  ) {
    throw new ORPCError("BAD_REQUEST", {
      message: "Le nombre de sessions doit être supérieur à 0.",
    });
  }
}

// ─── Router ────────────────────────────────────────────────────────────────

export const planRouter = {
  /**
   * 🔍 GET ALL PLANS
   */
  getAll: protectedProcedure.plan.getAll.handler(async ({ input }) => {
    const { page, limit, isActive } = input.query;
    const offset = (page - 1) * limit;

    const where =
      isActive !== undefined
        ? and(eq(plan.isActive, isActive), notDeleted)
        : notDeleted;

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(plan)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(plan.createdAt)),

      db.select({ total: count() }).from(plan).where(where),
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
   * 🔍 GET PLAN BY ID
   */
  getById: protectedProcedure.plan.getById.handler(async ({ input }) => {
    const result = await getPlanOrThrow(input.params.id);

    return { data: result, error: null };
  }),

  /**
   * ➕ CREATE PLAN
   */
  create: protectedProcedure.plan.create.handler(async ({ input }) => {
    validatePlanInput(input.body);

    const [result] = await db
      .insert(plan)
      .values({
        name: input.body.name,
        description: input.body.description,
        durationMinutes: input.body.durationMinutes,
        price: input.body.price,
        maxConcurrentSessions: input.body.maxConcurrentSessions ?? 1,
        dataLimitMB: input.body.dataLimitMB,
        validityDays: input.body.validityDays,
        isActive: input.body.isActive ?? true,
      })
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la création du plan.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ✏️ UPDATE PLAN
   */
  update: protectedProcedure.plan.update.handler(async ({ input }) => {
    const existing = await getPlanOrThrow(input.params.id);

    validatePlanInput(input.body);

    const [result] = await db
      .update(plan)
      .set({
        ...(input.body.name !== undefined && { name: input.body.name }),
        ...(input.body.description !== undefined && {
          description: input.body.description,
        }),
        ...(input.body.durationMinutes !== undefined && {
          durationMinutes: input.body.durationMinutes,
        }),
        ...(input.body.price !== undefined && {
          price: input.body.price,
        }),
        ...(input.body.maxConcurrentSessions !== undefined && {
          maxConcurrentSessions: input.body.maxConcurrentSessions,
        }),
        ...(input.body.dataLimitMB !== undefined && {
          dataLimitMB: input.body.dataLimitMB,
        }),
        ...(input.body.validityDays !== undefined && {
          validityDays: input.body.validityDays,
        }),
        ...(input.body.isActive !== undefined && {
          isActive: input.body.isActive,
        }),
        updatedAt: new Date(),
      })
      .where(eq(plan.id, existing.id))
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la mise à jour du plan.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ❌ DELETE PLAN (soft delete)
   */
  delete: protectedProcedure.plan.delete.handler(async ({ input }) => {
    const existing = await getPlanOrThrow(input.params.id);

    const now = new Date();

    await db
      .update(plan)
      .set({
        deletedAt: now,
        updatedAt: now,
      })
      .where(eq(plan.id, existing.id));

    return {
      data: {
        success: true,
      },
      error: null,
    };
  }),

  /**
   * 🔄 TOGGLE PLAN STATUS
   */
  toggleStatus: protectedProcedure.plan.toggleStatus.handler(
    async ({ input }) => {
      const existing = await getPlanOrThrow(input.params.id);

      const [result] = await db
        .update(plan)
        .set({
          isActive: !existing.isActive,
          updatedAt: new Date(),
        })
        .where(eq(plan.id, existing.id))
        .returning();

      if (!result) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Erreur lors du changement de statut.",
        });
      }

      return { data: result, error: null };
    },
  ),
};