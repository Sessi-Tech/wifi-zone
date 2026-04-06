import { payment } from "@repo/shared";
import { db } from "@repo/shared/db";

import { eq, and, desc, count } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import { protectedProcedure, publicProcedure } from "../index.js";

// ─── Helpers ───────────────────────────────────────────────────────────────

async function getPaymentOrThrow(id: string) {
  const result = await db.query.payment.findFirst({
    where: eq(payment.id, id),
  });

  if (!result) {
    throw new ORPCError("NOT_FOUND", { message: "Paiement introuvable." });
  }

  return result;
}

// ─── Router ────────────────────────────────────────────────────────────────

export const paymentRouter = {
  /**
   * 🔍 GET ALL PAYMENTS
   */
  getAll: protectedProcedure.payment.getAll.handler(async ({ input }) => {
    const { page, limit, status, provider, planId } = input.query;
    const offset = (page - 1) * limit;

    const filters = [
      status ? eq(payment.status, status) : undefined,
      provider ? eq(payment.provider, provider) : undefined,
      planId ? eq(payment.planId, planId) : undefined,
    ].filter((v): v is NonNullable<typeof v> => !!v);

    const where = filters.length ? and(...filters) : undefined;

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
    const result = await getPaymentOrThrow(input.params.id);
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
  initiate: publicProcedure.payment.initiate.handler(async ({ input }) => {
    const [result] = await db
      .insert(payment)
      .values({
        reference: input.body.reference,
        idempotencyKey: input.body.idempotencyKey,
        provider: input.body.provider,
        amount: input.body.amount,
        phoneNumber: input.body.phoneNumber,
        planId: input.body.planId,
        externalId: input.body.externalId ?? null,
        webhookPayload: input.body.webhookPayload ?? null,
        status: "PENDING",
      })
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la création du paiement.",
      });
    }

    // TODO: Intégration réelle Mobile Money (MTN MoMo, Moov, Wave)
    // - Appeler l'API du provider pour initier le paiement
    // - Récupérer la redirectUrl ou le USSD push
    return {
      data: {
        payment: result,
        redirectUrl: undefined,
      },
      error: null,
    };
  }),

  /**
   * 🔔 WEBHOOK (public — appelé par les providers)
   */
  webhook: publicProcedure.payment.webhook.handler(async ({ input }) => {
    // TODO: Implémenter la validation HMAC du webhook
    // TODO: Mettre à jour le statut du paiement
    // TODO: Créer le voucher si paiement COMPLETED
    // TODO: Logger l'événement dans payment_log
    return { data: { received: true }, error: null };
  }),

  /**
   * ✏️ UPDATE PAYMENT (admin)
   */
  update: protectedProcedure.payment.update.handler(async ({ input }) => {
    await getPaymentOrThrow(input.params.id);

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (input.body.reference !== undefined) updateData.reference = input.body.reference;
    if (input.body.externalId !== undefined) updateData.externalId = input.body.externalId;
    if (input.body.idempotencyKey !== undefined) updateData.idempotencyKey = input.body.idempotencyKey;
    if (input.body.status !== undefined) updateData.status = input.body.status;
    if (input.body.provider !== undefined) updateData.provider = input.body.provider;
    if (input.body.amount !== undefined) updateData.amount = input.body.amount;
    if (input.body.phoneNumber !== undefined) updateData.phoneNumber = input.body.phoneNumber;
    if (input.body.planId !== undefined) updateData.planId = input.body.planId;
    if (input.body.webhookPayload !== undefined) updateData.webhookPayload = input.body.webhookPayload;

    const [result] = await db
      .update(payment)
      .set(updateData)
      .where(eq(payment.id, input.params.id))
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors de la mise à jour du paiement.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * 💸 REFUND
   */
  refund: protectedProcedure.payment.refund.handler(async ({ input }) => {
    const existing = await getPaymentOrThrow(input.params.id);

    if (existing.status !== "COMPLETED") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Seuls les paiements complétés peuvent être remboursés.",
      });
    }

    // TODO: Appeler l'API du provider pour initier le remboursement

    const [result] = await db
      .update(payment)
      .set({
        status: "REFUNDED",
        updatedAt: new Date(),
      })
      .where(eq(payment.id, input.params.id))
      .returning();

    if (!result) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Erreur lors du remboursement.",
      });
    }

    return { data: result, error: null };
  }),

  /**
   * 🔁 VERIFY PAYMENT STATUS
   */
  verify: protectedProcedure.payment.verify.handler(async ({ input }) => {
    const existing = await getPaymentOrThrow(input.params.id);

    // TODO: Appeler l'API du provider pour vérifier le statut réel
    // - MTN MoMo: GET /collection/v1_0/requesttopay/{referenceId}
    // - Moov Money: vérification par API
    // - Wave: vérification par API
    //
    // Pour l'instant, on retourne le statut actuel en DB

    if (existing.status === "PENDING") {
      // Simuler une vérification — en production, appeler le provider
      // const providerStatus = await checkProviderStatus(existing);
      // if (providerStatus === "COMPLETED") {
      //   await db.update(payment).set({ status: "COMPLETED", updatedAt: new Date() })
      //     .where(eq(payment.id, existing.id));
      //   // Créer le voucher...
      // }
    }

    // Re-lire le paiement (potentiellement mis à jour)
    const result = await getPaymentOrThrow(input.params.id);

    return { data: result, error: null };
  }),
};
