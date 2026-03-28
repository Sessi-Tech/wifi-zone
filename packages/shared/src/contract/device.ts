import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  deviceSelectSchema,
  deviceInsertSchema,
  deviceUpdateSchema,
} from "../schema/device.js";

const path = "/devices";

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

// ─── Device Contract ───────────────────────────────────────────────────────

export const deviceContract = oc.router({
  /**
   * 🔍 GET ALL DEVICES
   */
  getAll: oc
    .route({
      method: "GET",
      path,
      tags: ["Device"],
      inputStructure: "detailed",
      summary: "List all known devices",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          macAddress: z.string().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(deviceSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔍 GET DEVICE BY ID
   */
  getById: oc
    .route({
      method: "GET",
      path: `${path}/{id}`,
      tags: ["Device"],
      inputStructure: "detailed",
      summary: "Get a device by ID",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(z.union([SuccessResponse(deviceSelectSchema), ErrorResponse])),

  /**
   * 🔍 GET DEVICE BY MAC ADDRESS
   */
  getByMac: oc
    .route({
      method: "GET",
      path: `${path}/mac/{macAddress}`,
      tags: ["Device"],
      inputStructure: "detailed",
      summary: "Get a device by MAC address",
    })
    .input(
      z.object({
        params: z.object({ macAddress: z.string().min(1) }),
      }),
    )
    .output(z.union([SuccessResponse(deviceSelectSchema), ErrorResponse])),

  /**
   * ➕ REGISTER DEVICE (upsert by MAC)
   */
  register: oc
    .route({
      method: "POST",
      path,
      tags: ["Device"],
      inputStructure: "detailed",
      summary: "Register or upsert a device",
    })
    .input(
      z.object({
        body: deviceInsertSchema,
      }),
    )
    .output(z.union([SuccessResponse(deviceSelectSchema), ErrorResponse])),

  /**
   * ✏️ UPDATE DEVICE
   */
  update: oc
    .route({
      method: "PATCH",
      path: `${path}/{id}`,
      tags: ["Device"],
      inputStructure: "detailed",
      summary: "Update device metadata",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
        body: deviceUpdateSchema,
      }),
    )
    .output(z.union([SuccessResponse(deviceSelectSchema), ErrorResponse])),

  /**
   * ❌ DELETE DEVICE
   */
  delete: oc
    .route({
      method: "DELETE",
      path: `${path}/{id}`,
      tags: ["Device"],
      inputStructure: "detailed",
      summary: "Remove a device record",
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
