import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  voucherSelectSchema,
  voucherInsertSchema,
  voucherUpdateSchema,
} from "../schema/voucher.js";

const path = "/vouchers";

// ─── Shared helpers ────────────────────────────────────────────────────────

const PaginationMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

const SuccessResponse = <T extends z.ZodTypeAny>(schema: T) =>
  z.object({ data: schema, error: z.null() });

const ErrorResponse = z.object({
  data: z.null(),
  error: z.string(),
});

// ─── Voucher Contract ──────────────────────────────────────────────────────

export const voucherContract = oc.router({
  /**
   * 🔍 GET ALL VOUCHERS
   */
  getAll: oc
    .route({
      method: "GET",
      path,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "List all vouchers",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          status: z.enum(["UNUSED", "ACTIVE", "PAUSED", "EXPIRED"]).optional(),
          source: z.enum(["SYSTEM", "ADMIN"]).optional(),
          paymentId: z.string().uuid().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(voucherSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔍 GET VOUCHER BY ID
   */
  getById: oc
    .route({
      method: "GET",
      path: `${path}/{id}`,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "Get a voucher by ID",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(z.union([SuccessResponse(voucherSelectSchema), ErrorResponse])),

  /**
   * 🔍 GET VOUCHER BY USERNAME
   */
  getByUsername: oc
    .route({
      method: "GET",
      path: `${path}/username/{username}`,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "Get a voucher by its username (hotspot login)",
    })
    .input(
      z.object({
        params: z.object({ username: z.string().min(1) }),
      }),
    )
    .output(z.union([SuccessResponse(voucherSelectSchema), ErrorResponse])),

  /**
   * ➕ CREATE VOUCHER (admin manual creation)
   */
  create: oc
    .route({
      method: "POST",
      path,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "Create a voucher manually (admin)",
    })
    .input(
      z.object({
        body: voucherInsertSchema,
      }),
    )
    .output(z.union([SuccessResponse(voucherSelectSchema), ErrorResponse])),

  /**
   * ✏️ UPDATE VOUCHER
   */
  update: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}`,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "Partially update a voucher",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
        body: voucherUpdateSchema,
      }),
    )
    .output(z.union([SuccessResponse(voucherSelectSchema), ErrorResponse])),

  /**
   * ⏸️ PAUSE / ▶️ RESUME VOUCHER
   */
  togglePause: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}/toggle-pause`,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "Pause or resume a voucher",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(z.union([SuccessResponse(voucherSelectSchema), ErrorResponse])),

  /**
   * ❌ REVOKE VOUCHER (expire immediately)
   */
  revoke: oc
    .route({
      method: "DELETE",
      path: `${path}/{id}`,
      tags: ["Voucher"],
      inputStructure: "detailed",
      summary: "Revoke (expire) a voucher",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(z.object({ success: z.boolean() })),
        ErrorResponse,
      ]),
    ),
});
