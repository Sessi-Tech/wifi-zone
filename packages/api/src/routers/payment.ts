import { db, payment } from "@repo/shared";
import { eq, and, desc, count } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../index.js";

export const paymentRouter = {
  /**
   * 🔍 GET ALL PAYMENTS
   */
  getAll: protectedProcedure.payment.getAll.handler(async ({ input }) => {
    const { page, limit, status, provider, planId } = input.query;
    const offset = (page - 1) * limit;

    const where = and(
      ...[
        status ? eq(payment.status, status) : undefined,
        provider ? eq(payment.provider, provider) : undefined,
        planId ? eq(payment.planId, planId) : undefined,
      ].filter((v): v is NonNullable<typeof v> => !!v),
    );

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(payment)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(payment.createdAt)),
      db.select({ total: count() }).from(payment).where(where),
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
   * 🔍 GET PAYMENT BY ID
   */
  getById: protectedProcedure.payment.getById.handler(async ({ input }) => {
    const result = await db.query.payment.findFirst({
      where: eq(payment.id, input.params.id),
    });

    if (!result) {
      throw new ORPCError("NOT_FOUND", { message: "Paiement introuvable." });
    }

    return { data: result, error: null };
  }),

  /**
   * 🔍 GET PAYMENT BY REFERENCE
   */
  getByReference: protectedProcedure.payment.getByReference.handler(
    async ({ input }) => {
      const result = await db.query.payment.findFirst({
        where: eq(payment.reference, input.params.reference),
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", { message: "Paiement introuvable." });
      }

      return { data: result, error: null };
    },
  ),

  /**
   * 💳 INITIATE PAYMENT
   */
  initiate: protectedProcedure.payment.initiate.handler(async ({ input }) => {
    // Logic for Mobile Money initiation would go here
    const [result] = await db
      .insert(payment)
      .values({
        reference: input.body.reference,
        idempotencyKey: input.body.idempotencyKey,
        provider: (input.body.provider as any),
        amount: input.body.amount,
        phoneNumber: input.body.phoneNumber,
        planId: input.body.planId,
        externalId: input.body.externalId,
        webhookPayload: input.body.webhookPayload,
        status: "PENDING",
      } as any)
      .returning();

    return {
      data: {
        payment: result!,
        redirectUrl: "https://checkout.provider.com/...",
      },
      error: null,
    };
  }),

  /**
   * 🔔 WEBHOOK
   */
  webhook: protectedProcedure.payment.webhook.handler(async ({ input }) => {
    // Webhook logic
    return { data: { received: true }, error: null };
  }),

  /**
   * ✏️ UPDATE PAYMENT (admin)
   */
  update: protectedProcedure.payment.update.handler(async ({ input }) => {
    const [result] = await db
      .update(payment)
      .set({
        reference: input.body.reference,
        externalId: input.body.externalId,
        idempotencyKey: input.body.idempotencyKey,
        status: (input.body.status as any),
        provider: (input.body.provider as any),
        amount: input.body.amount,
        phoneNumber: input.body.phoneNumber,
        planId: input.body.planId,
        webhookPayload: input.body.webhookPayload,
        updatedAt: new Date(),
      } as any)
      .where(eq(payment.id, input.params.id))
      .returning();

    return { data: result!, error: null };
  }),

  /**
   * 💸 REFUND
   */
  refund: protectedProcedure.payment.refund.handler(async ({ input }) => {
    const [result] = await db
      .update(payment)
      .set({
        status: "REFUNDED",
        updatedAt: new Date(),
      })
      .where(eq(payment.id, input.params.id))
      .returning();

    return { data: result!, error: null };
  }),
};
