import { db, clientSession } from "@repo/shared";
import { eq, and, count, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

export const clientSessionRouter = {
  /**
   * 🔍 GET ALL SESSIONS
   */
  getAll: protectedProcedure.clientSession.getAll.handler(async ({ input }) => {
    const { page, limit, isActive, voucherId, deviceId } = input.query;
    const offset = (page - 1) * limit;

    const where = and(
      ...[
        isActive !== undefined ? eq(clientSession.isActive, isActive) : undefined,
        voucherId ? eq(clientSession.voucherId, voucherId) : undefined,
        deviceId ? eq(clientSession.deviceId, deviceId) : undefined,
      ].filter((v): v is NonNullable<typeof v> => !!v),
    );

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
      const result = await db.query.clientSession.findFirst({
        where: eq(clientSession.id, input.params.id),
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", { message: "Session introuvable." });
      }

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
        startTime: input.body.startTime,
        endTime: input.body.endTime,
        isActive: input.body.isActive,
        bytesDownloaded: input.body.bytesDownloaded,
        bytesUploaded: input.body.bytesUploaded,
        ipAddress: input.body.ipAddress,
        userAgent: input.body.userAgent,
        terminationReason: (input.body.terminationReason as any),
        sessionDuration: input.body.sessionDuration,
      } as any)
      .returning();
    return { data: result!, error: null };
  }),

  update: protectedProcedure.clientSession.update.handler(async ({ input }) => {
    const [result] = await db
      .update(clientSession)
      .set({
        startTime: input.body.startTime,
        endTime: input.body.endTime,
        isActive: input.body.isActive,
        bytesDownloaded: input.body.bytesDownloaded,
        bytesUploaded: input.body.bytesUploaded,
        ipAddress: input.body.ipAddress,
        userAgent: input.body.userAgent,
        terminationReason: (input.body.terminationReason as any),
        sessionDuration: input.body.sessionDuration,
        // voucherId and deviceId are omitted in the update schema
      } as any)
      .where(eq(clientSession.id, input.params.id))
      .returning();
    return { data: result!, error: null };
  }),

  /**
   * ⏹️ TERMINATE
   */
  terminate: protectedProcedure.clientSession.terminate.handler(
    async ({ input }) => {
      await db
        .update(clientSession)
        .set({
          isActive: false,
          endTime: new Date(),
          terminationReason: input.body.reason || "USER_DISCONNECT",
        })
        .where(eq(clientSession.id, input.params.id));

      return { data: { success: true }, error: null };
    },
  ),
};
