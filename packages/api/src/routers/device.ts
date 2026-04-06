import { device } from "@repo/shared";
import { db } from "@repo/shared/db";

import { eq, count, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

export const deviceRouter = {
  /**
   * 🔍 GET ALL DEVICES
   */
  getAll: protectedProcedure.device.getAll.handler(async ({ input }) => {
    const { page, limit, macAddress } = input.query;
    const offset = (page - 1) * limit;

    const where = macAddress ? eq(device.macAddress, macAddress) : undefined;

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(device)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(device.createdAt)),
      db.select({ total: count() }).from(device).where(where),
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
   * 🔍 GET DEVICE BY ID
   */
  getById: protectedProcedure.device.getById.handler(async ({ input }) => {
    const result = await db.query.device.findFirst({
      where: eq(device.id, input.params.id),
    });

    if (!result) {
      throw new ORPCError("NOT_FOUND", { message: "Appareil introuvable." });
    }

    return { data: result, error: null };
  }),

  /**
   * 🔍 GET DEVICE BY MAC
   */
  getByMac: protectedProcedure.device.getByMac.handler(async ({ input }) => {
    const result = await db.query.device.findFirst({
      where: eq(device.macAddress, input.params.macAddress),
    });

    if (!result) {
      throw new ORPCError("NOT_FOUND", { message: "Appareil introuvable." });
    }

    return { data: result, error: null };
  }),

  /**
   * ➕ REGISTER
   */
  register: protectedProcedure.device.register.handler(async ({ input }) => {
    const [result] = await db
      .insert(device)
      .values(input.body)
      .onConflictDoUpdate({
        target: device.macAddress,
        set: {
          ...input.body,
          lastSeenAt: new Date(),
        },
      })
      .returning();

    return { data: result!, error: null };
  }),

  /**
   * ✏️ UPDATE
   */
  update: protectedProcedure.device.update.handler(async ({ input }) => {
    const [result] = await db
      .update(device)
      .set(input.body)
      .where(eq(device.id, input.params.id))
      .returning();

    return { data: result!, error: null };
  }),

  /**
   * ❌ DELETE
   */
  delete: protectedProcedure.device.delete.handler(async ({ input }) => {
    await db.delete(device).where(eq(device.id, input.params.id));
    return { data: { success: true }, error: null };
  }),
};
