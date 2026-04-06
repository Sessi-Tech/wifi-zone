import { voucher } from "@repo/shared";
import { db } from "@repo/shared/db";

import { eq, and, count, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

// ─── Helpers ───────────────────────────────────────────────────────────────

async function getVoucherOrThrow(id: string) {
  const result = await db.query.voucher.findFirst({
    where: eq(voucher.id, id),
  });

  if (!result) {
    throw new ORPCError("NOT_FOUND", { message: "Voucher introuvable." });
  }

  return result;
}

// ─── Router ────────────────────────────────────────────────────────────────

export const voucherRouter = {
  /**
   * 🔍 GET ALL VOUCHERS
   */
  getAll: protectedProcedure.voucher.getAll.handler(async ({ input }) => {
    const { page, limit, status, source, paymentId } = input.query;
    const offset = (page - 1) * limit;

    const filters = [
      status ? eq(voucher.status, status) : undefined,
      source ? eq(voucher.source, source) : undefined,
      paymentId ? eq(voucher.paymentId, paymentId) : undefined,
    ].filter((v): v is NonNullable<typeof v> => !!v);

    const where = filters.length ? and(...filters) : undefined;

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
    const result = await getVoucherOrThrow(input.params.id);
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
        maxConcurrentSessions: input.body.maxConcurrentSessions ?? 1,
        paymentId: input.body.paymentId ?? null,
        source: input.body.source ?? "ADMIN",
        status: input.body.status ?? "UNUSED",
        expiresAt: input.body.expiresAt ?? null,
        createdBy: input.body.createdBy ?? null,
        mikrotikUserId: input.body.mikrotikUserId ?? null,
      })
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la création du voucher.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ✏️ UPDATE
   */
  update: protectedProcedure.voucher.update.handler(async ({ input }) => {
    await getVoucherOrThrow(input.params.id);

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (input.body.username !== undefined) updateData.username = input.body.username;
    if (input.body.passwordHash !== undefined) updateData.passwordHash = input.body.passwordHash;
    if (input.body.durationMinutes !== undefined) updateData.durationMinutes = input.body.durationMinutes;
    if (input.body.remainingTime !== undefined) updateData.remainingTime = input.body.remainingTime;
    if (input.body.maxConcurrentSessions !== undefined) updateData.maxConcurrentSessions = input.body.maxConcurrentSessions;
    if (input.body.paymentId !== undefined) updateData.paymentId = input.body.paymentId;
    if (input.body.source !== undefined) updateData.source = input.body.source;
    if (input.body.status !== undefined) updateData.status = input.body.status;
    if (input.body.expiresAt !== undefined) updateData.expiresAt = input.body.expiresAt;
    if (input.body.createdBy !== undefined) updateData.createdBy = input.body.createdBy;
    if (input.body.mikrotikUserId !== undefined) updateData.mikrotikUserId = input.body.mikrotikUserId;

    const [result] = await db
      .update(voucher)
      .set(updateData)
      .where(eq(voucher.id, input.params.id))
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la mise à jour du voucher.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ⏸️ TOGGLE PAUSE
   */
  togglePause: protectedProcedure.voucher.togglePause.handler(
    async ({ input }) => {
      const existing = await getVoucherOrThrow(input.params.id);

      if (existing.status !== "ACTIVE" && existing.status !== "PAUSED") {
        throw new ORPCError("BAD_REQUEST", {
          message: "Seuls les vouchers actifs ou en pause peuvent être basculés.",
        });
      }

      const [result] = await db
        .update(voucher)
        .set({
          status: existing.status === "PAUSED" ? "ACTIVE" : "PAUSED",
          updatedAt: new Date(),
        })
        .where(eq(voucher.id, input.params.id))
        .returning();

      if (!result) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Erreur lors du changement de statut.",
        });
      }

      return { data: result, error: null };
    },
  ),

  /**
   * ❌ REVOKE
   */
  revoke: protectedProcedure.voucher.revoke.handler(async ({ input }) => {
    await getVoucherOrThrow(input.params.id);

    await db
      .update(voucher)
      .set({ status: "EXPIRED", updatedAt: new Date() })
      .where(eq(voucher.id, input.params.id));

    return { data: { success: true }, error: null };
  }),
};
