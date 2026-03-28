import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  planSelectSchema,
  planInsertSchema,
  planUpdateSchema,
} from "../schema/plan.js";

const path = "/plans";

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

// ─── Plan Contract ─────────────────────────────────────────────────────────

export const planContract = oc.router({
  /**
   * 🔍 GET ALL PLANS (pagination + optional isActive filter)
   */
  getAll: oc
    .route({
      method: "GET",
      path,
      tags: ["Plan"],
      inputStructure: "detailed",
      summary: "List all plans",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          isActive: z.coerce.boolean().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(planSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔍 GET PLAN BY ID
   */
  getById: oc
    .route({
      method: "GET",
      path: `${path}/{id}`,
      tags: ["Plan"],
      inputStructure: "detailed",
      summary: "Get a plan by ID",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(z.union([SuccessResponse(planSelectSchema), ErrorResponse])),

  /**
   * ➕ CREATE PLAN
   */
  create: oc
    .route({
      method: "POST",
      path,
      tags: ["Plan"],
      inputStructure: "detailed",
      summary: "Create a new plan",
    })
    .input(
      z.object({
        body: planInsertSchema,
      }),
    )
    .output(z.union([SuccessResponse(planSelectSchema), ErrorResponse])),

  /**
   * ✏️ UPDATE PLAN (PATCH = partial)
   */
  update: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}`,
      tags: ["Plan"],
      inputStructure: "detailed",
      summary: "Partially update a plan",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
        body: planUpdateSchema,
      }),
    )
    .output(z.union([SuccessResponse(planSelectSchema), ErrorResponse])),

  /**
   * ❌ DELETE PLAN (soft-delete via deletedAt)
   */
  delete: oc
    .route({
      method: "DELETE",
      path: `${path}/{id}`,
      tags: ["Plan"],
      inputStructure: "detailed",
      summary: "Delete a plan",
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

  /**
   * 🔄 TOGGLE PLAN STATUS (enable / disable)
   */
  toggleStatus: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}/toggle`,
      tags: ["Plan"],
      inputStructure: "detailed",
      summary: "Toggle plan active status",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(z.union([SuccessResponse(planSelectSchema), ErrorResponse])),
});