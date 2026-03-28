import { db, voucher } from "@repo/shared";
import { eq, and, count, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

export const voucherRouter = {
  /**
   * 🔍 GET ALL VOUCHERS
   */
  getAll: protectedProcedure.voucher.getAll.handler(async ({ input }) => {
    const { page, limit, status, source, paymentId } = input.query;
    const offset = (page - 1) * limit;

    const where = and(
      ...[
        status ? eq(voucher.status, status) : undefined,
        source ? eq(voucher.source, source) : undefined,
        paymentId ? eq(voucher.paymentId, paymentId) : undefined,
      ].filter((v): v is NonNullable<typeof v> => !!v),
    );

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(voucher)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(voucher.createdAt)),
      db.select({ total: count() }).from(voucher).where(where),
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
   * 🔍 GET BY ID
   */
  getById: protectedProcedure.voucher.getById.handler(async ({ input }) => {
    const result = await db.query.voucher.findFirst({
      where: eq(voucher.id, input.params.id),
    });

    if (!result) {
      throw new ORPCError("NOT_FOUND", { message: "Voucher introuvable." });
    }

    return { data: result, error: null };
  }),

  /**
   * 🔍 GET BY USERNAME
   */
  getByUsername: protectedProcedure.voucher.getByUsername.handler(
    async ({ input }) => {
      const result = await db.query.voucher.findFirst({
        where: eq(voucher.username, input.params.username),
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", { message: "Voucher introuvable." });
      }

      return { data: result, error: null };
    },
  ),

  /**
   * ➕ CREATE (admin)
   */
  create: protectedProcedure.voucher.create.handler(async ({ input }) => {
    const [result] = await db
      .insert(voucher)
      .values({
        username: input.body.username,
        passwordHash: input.body.passwordHash,
        durationMinutes: input.body.durationMinutes,
        remainingTime: input.body.remainingTime,
        maxConcurrentSessions: input.body.maxConcurrentSessions,
        paymentId: input.body.paymentId,
        source: (input.body.source as any),
        status: (input.body.status as any),
        expiresAt: input.body.expiresAt,
        createdBy: input.body.createdBy,
        mikrotikUserId: input.body.mikrotikUserId,
      } as any)
      .returning();
    return { data: result!, error: null };
  }),

  update: protectedProcedure.voucher.update.handler(async ({ input }) => {
    const [result] = await db
      .update(voucher)
      .set({
        username: input.body.username,
        passwordHash: input.body.passwordHash,
        durationMinutes: input.body.durationMinutes,
        remainingTime: input.body.remainingTime,
        maxConcurrentSessions: input.body.maxConcurrentSessions,
        paymentId: input.body.paymentId,
        source: (input.body.source as any),
        status: (input.body.status as any),
        expiresAt: input.body.expiresAt,
        createdBy: input.body.createdBy,
        mikrotikUserId: input.body.mikrotikUserId,
        updatedAt: new Date(),
      } as any)
      .where(eq(voucher.id, input.params.id))
      .returning();
    return { data: result!, error: null };
  }),

  /**
   * ⏸️ TOGGLE PAUSE
   */
  togglePause: protectedProcedure.voucher.togglePause.handler(
    async ({ input }) => {
      const existing = await db.query.voucher.findFirst({
        where: eq(voucher.id, input.params.id),
      });

      if (!existing) {
        throw new ORPCError("NOT_FOUND", { message: "Voucher introuvable." });
      }

      const [result] = await db
        .update(voucher)
        .set({
          status: existing.status === "PAUSED" ? "ACTIVE" : "PAUSED",
          updatedAt: new Date(),
        })
        .where(eq(voucher.id, input.params.id))
        .returning();

      return { data: result!, error: null };
    },
  ),

  /**
   * ❌ REVOKE
   */
  revoke: protectedProcedure.voucher.revoke.handler(async ({ input }) => {
    await db
      .update(voucher)
      .set({ status: "EXPIRED", updatedAt: new Date() })
      .where(eq(voucher.id, input.params.id));
    return { data: { success: true }, error: null };
  }),
};
