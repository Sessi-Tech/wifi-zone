import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  paymentSelectSchema,
  paymentInsertSchema,
  paymentUpdateSchema,
} from "../schema/payment.js";

const path = "/payments";

// ─── ENUMS (centralisés pour éviter duplication) ───────────────────────────

const PaymentStatusEnum = z.enum([
  "PENDING",
  "COMPLETED",
  "FAILED",
  "REFUNDED",
]);

const PaymentProviderEnum = z.enum([
  "MTN_MOMO",
  "MOOV_MONEY",
  "WAVE",
  "MANUAL",
]);

// ─── Shared helpers ────────────────────────────────────────────────────────

const PaginationMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

const SuccessResponse = <T extends z.ZodTypeAny>(schema: T) =>
  z.object({
    data: schema,
    error: z.null(),
  });

const ErrorResponse = z.object({
  data: z.null(),
  error: z.string(),
});

// ─── Payment Contract ──────────────────────────────────────────────────────

export const paymentContract = oc.router({
  /**
   * 🔍 GET ALL PAYMENTS
   */
  getAll: oc
    .route({
      method: "GET",
      path,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "List all payments",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          status: PaymentStatusEnum.optional(),
          provider: PaymentProviderEnum.optional(),
          planId: z.string().uuid().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(paymentSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔍 GET PAYMENT BY ID
   */
  getById: oc
    .route({
      method: "GET",
      path: `${path}/{id}`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Get a payment by ID",
    })
    .input(
      z.object({
        params: z.object({
          id: z.string().uuid(),
        }),
      }),
    )
    .output(z.union([SuccessResponse(paymentSelectSchema), ErrorResponse])),

  /**
   * 🔍 GET PAYMENT BY REFERENCE
   */
  getByReference: oc
    .route({
      method: "GET",
      path: `${path}/reference/{reference}`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Get a payment by reference",
    })
    .input(
      z.object({
        params: z.object({
          reference: z.string().min(3),
        }),
      }),
    )
    .output(z.union([SuccessResponse(paymentSelectSchema), ErrorResponse])),

  /**
   * 💳 INITIATE PAYMENT
   */
  initiate: oc
    .route({
      method: "POST",
      path: `${path}/initiate`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Initiate Mobile Money payment",
    })
    .input(
      z.object({
        body: paymentInsertSchema,
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            payment: paymentSelectSchema,
            redirectUrl: z.string().url().optional(),
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔔 WEBHOOK (sécurisé)
   */
  webhook: oc
    .route({
      method: "POST",
      path: `${path}/webhook/{provider}`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Handle provider webhook",
    })
    .input(
      z.object({
        params: z.object({
          provider: PaymentProviderEnum,
        }),
        headers: z
          .object({
            "x-webhook-signature": z.string().optional(),
            "x-request-id": z.string().optional(),
          })
          .passthrough(),
        body: z.record(z.string(), z.unknown()),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            received: z.boolean(),
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * ✏️ UPDATE PAYMENT (ADMIN)
   */
  update: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Update payment (admin)",
    })
    .input(
      z.object({
        params: z.object({
          id: z.string().uuid(),
        }),
        body: paymentUpdateSchema,
      }),
    )
    .output(z.union([SuccessResponse(paymentSelectSchema), ErrorResponse])),

  /**
   * 💸 REFUND PAYMENT
   */
  refund: oc
    .route({
      method: "POST",
      path: `${path}/{id}/refund`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Refund payment",
    })
    .input(
      z.object({
        params: z.object({
          id: z.string().uuid(),
        }),
        body: z.object({
          reason: z.string().min(3).optional(),
        }),
      }),
    )
    .output(z.union([SuccessResponse(paymentSelectSchema), ErrorResponse])),

  /**
   * 🔁 VERIFY PAYMENT (très important pour Mobile Money)
   */
  verify: oc
    .route({
      method: "POST",
      path: `${path}/{id}/verify`,
      tags: ["Payment"],
      inputStructure: "detailed",
      summary: "Verify payment status with provider",
    })
    .input(
      z.object({
        params: z.object({
          id: z.string().uuid(),
        }),
      }),
    )
    .output(z.union([SuccessResponse(paymentSelectSchema), ErrorResponse])),
});