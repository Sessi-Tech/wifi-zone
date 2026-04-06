import { clientSession } from "@repo/shared";
import { db } from "@repo/shared/db";

import { eq, and, count, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

// ─── Helpers ───────────────────────────────────────────────────────────────

async function getSessionOrThrow(id: string) {
  const result = await db.query.clientSession.findFirst({
    where: eq(clientSession.id, id),
  });

  if (!result) {
    throw new ORPCError("NOT_FOUND", { message: "Session introuvable." });
  }

  return result;
}

// ─── Router ────────────────────────────────────────────────────────────────

export const clientSessionRouter = {
  /**
   * 🔍 GET ALL SESSIONS
   */
  getAll: protectedProcedure.clientSession.getAll.handler(async ({ input }) => {
    const { page, limit, isActive, voucherId, deviceId } = input.query;
    const offset = (page - 1) * limit;

    const filters = [
      isActive !== undefined ? eq(clientSession.isActive, isActive) : undefined,
      voucherId ? eq(clientSession.voucherId, voucherId) : undefined,
      deviceId ? eq(clientSession.deviceId, deviceId) : undefined,
    ].filter((v): v is NonNullable<typeof v> => !!v);

    const where = filters.length ? and(...filters) : undefined;

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(clientSession)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(clientSession.startTime)),
      db.select({ total: count() }).from(clientSession).where(where),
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
  getById: protectedProcedure.clientSession.getById.handler(
    async ({ input }) => {
      const result = await getSessionOrThrow(input.params.id);
      return { data: result, error: null };
    },
  ),

  /**
   * 🔍 GET ACTIVE SESSIONS FOR VOUCHER
   */
  getActiveByVoucher: protectedProcedure.clientSession.getActiveByVoucher.handler(
    async ({ input }) => {
      const result = await db.query.clientSession.findMany({
        where: and(
          eq(clientSession.voucherId, input.params.voucherId),
          eq(clientSession.isActive, true),
        ),
      });

      return { data: result, error: null };
    },
  ),

  /**
   * ▶️ START
   */
  start: protectedProcedure.clientSession.start.handler(async ({ input }) => {
    const [result] = await db
      .insert(clientSession)
      .values({
        voucherId: input.body.voucherId,
        deviceId: input.body.deviceId,
        startTime: input.body.startTime ?? new Date(),
        endTime: input.body.endTime ?? null,
        isActive: input.body.isActive ?? true,
        bytesDownloaded: input.body.bytesDownloaded ?? 0,
        bytesUploaded: input.body.bytesUploaded ?? 0,
        ipAddress: input.body.ipAddress ?? null,
        userAgent: input.body.userAgent ?? null,
        terminationReason: input.body.terminationReason ?? null,
        sessionDuration: input.body.sessionDuration ?? null,
      })
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la création de la session.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ✏️ UPDATE (heartbeat / stats sync)
   */
  update: protectedProcedure.clientSession.update.handler(async ({ input }) => {
    await getSessionOrThrow(input.params.id);

    const updateData: Record<string, unknown> = {};

    if (input.body.startTime !== undefined) updateData.startTime = input.body.startTime;
    if (input.body.endTime !== undefined) updateData.endTime = input.body.endTime;
    if (input.body.isActive !== undefined) updateData.isActive = input.body.isActive;
    if (input.body.bytesDownloaded !== undefined) updateData.bytesDownloaded = input.body.bytesDownloaded;
    if (input.body.bytesUploaded !== undefined) updateData.bytesUploaded = input.body.bytesUploaded;
    if (input.body.ipAddress !== undefined) updateData.ipAddress = input.body.ipAddress;
    if (input.body.userAgent !== undefined) updateData.userAgent = input.body.userAgent;
    if (input.body.terminationReason !== undefined) updateData.terminationReason = input.body.terminationReason;
    if (input.body.sessionDuration !== undefined) updateData.sessionDuration = input.body.sessionDuration;

    const [result] = await db
      .update(clientSession)
      .set(updateData)
      .where(eq(clientSession.id, input.params.id))
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la mise à jour de la session.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * ⏹️ TERMINATE
   */
  terminate: protectedProcedure.clientSession.terminate.handler(
    async ({ input }) => {
      await getSessionOrThrow(input.params.id);

      await db
        .update(clientSession)
        .set({
          isActive: false,
          endTime: new Date(),
          terminationReason: input.body.reason ?? "USER_DISCONNECT",
        })
        .where(eq(clientSession.id, input.params.id));

      return { data: { success: true }, error: null };
    },
  ),
};
