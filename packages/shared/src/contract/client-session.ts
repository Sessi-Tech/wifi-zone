import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  clientSessionSelectSchema,
  clientSessionInsertSchema,
  clientSessionUpdateSchema,
} from "../schema/client-session.js";

const path = "/sessions";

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

// ─── Client Session Contract ───────────────────────────────────────────────

export const clientSessionContract = oc.router({
  /**
   * 🔍 GET ALL SESSIONS (admin)
   */
  getAll: oc
    .route({
      method: "GET",
      path,
      tags: ["ClientSession"],
      inputStructure: "detailed",
      summary: "List all client sessions",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          isActive: z.coerce.boolean().optional(),
          voucherId: z.string().uuid().optional(),
          deviceId: z.string().uuid().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(clientSessionSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔍 GET SESSION BY ID
   */
  getById: oc
    .route({
      method: "GET",
      path: `${path}/{id}`,
      tags: ["ClientSession"],
      inputStructure: "detailed",
      summary: "Get a session by ID",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(
      z.union([SuccessResponse(clientSessionSelectSchema), ErrorResponse]),
    ),

  /**
   * 🔍 GET ACTIVE SESSIONS FOR A VOUCHER
   */
  getActiveByVoucher: oc
    .route({
      method: "GET",
      path: `${path}/voucher/{voucherId}/active`,
      tags: ["ClientSession"],
      inputStructure: "detailed",
      summary: "Get active sessions for a given voucher",
    })
    .input(
      z.object({
        params: z.object({ voucherId: z.string().uuid() }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(z.array(clientSessionSelectSchema)),
        ErrorResponse,
      ]),
    ),

  /**
   * ▶️ START SESSION
   */
  start: oc
    .route({
      method: "POST",
      path,
      tags: ["ClientSession"],
      inputStructure: "detailed",
      summary: "Start a new client session",
    })
    .input(
      z.object({
        body: clientSessionInsertSchema,
      }),
    )
    .output(
      z.union([SuccessResponse(clientSessionSelectSchema), ErrorResponse]),
    ),

  /**
   * ✏️ UPDATE SESSION (heartbeat / stats sync)
   */
  update: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}`,
      tags: ["ClientSession"],
      inputStructure: "detailed",
      summary: "Update session stats (heartbeat)",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
        body: clientSessionUpdateSchema,
      }),
    )
    .output(
      z.union([SuccessResponse(clientSessionSelectSchema), ErrorResponse]),
    ),

  /**
   * ⏹️ TERMINATE SESSION
   */
  terminate: oc
    .route({
      method: "DELETE",
      path: `${path}/{id}`,
      tags: ["ClientSession"],
      inputStructure: "detailed",
      summary: "Terminate an active session",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
        body: z.object({
          reason: z
            .enum([
              "USER_DISCONNECT",
              "TIME_EXPIRED",
              "ADMIN_KILL",
              "NETWORK_LOST",
            ])
            .optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(z.object({ success: z.boolean() })),
        ErrorResponse,
      ]),
    ),
});
