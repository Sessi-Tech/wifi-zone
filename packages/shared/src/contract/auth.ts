import { oc } from "@orpc/contract";
import { z } from "zod";
import { createSelectSchema } from "drizzle-zod";
import { adminUser, logs } from "../schema/auth";

const authPath = "/auth";
const adminPath = "/admins";

// ─── Inline schemas (Better Auth manages most auth – these are for the REST layer) ──

const userSelectSchema = createSelectSchema(adminUser).extend({
  createdAt: z.coerce.date<Date>(),
  updatedAt: z.coerce.date<Date>(),
});

const logsSelectSchema = createSelectSchema(logs).extend({
  createdAt: z.coerce.date<Date>().nullable(),
});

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

// ─── Auth/Admin schemas ──────────────────────────────────────────────────────────

const UpdateProfileBodySchema = z.object({
  name: z.string().min(2).optional(),
  image: z.string().url().optional(),
});

// ─── Admin Contract ───────────────────────────────────────────────────────

export const adminContract = oc.router({
  /**
   * 👤 GET CURRENT ADMIN (me)
   */
  me: oc
    .route({
      method: "GET",
      path: `${authPath}/me`,
      tags: ["Auth"],
      inputStructure: "detailed",
      summary: "Get the currently authenticated admin",
    })
    .input(z.object({}))
    .output(z.union([SuccessResponse(userSelectSchema), ErrorResponse])),

  /**
   * ✏️ UPDATE PROFILE
   */
  updateProfile: oc
    .route({
      method: "PATCH",
      path: `${authPath}/me`,
      tags: ["Auth"],
      inputStructure: "detailed",
      summary: "Update the current admin's profile",
    })
    .input(z.object({ body: UpdateProfileBodySchema }))
    .output(z.union([SuccessResponse(userSelectSchema), ErrorResponse])),

  // ─── Admin management (SUPER_ADMIN) ───────────────────────────────────────

  /**
   * 🔍 LIST ALL ADMINS
   */
  listAdmins: oc
    .route({
      method: "GET",
      path: adminPath,
      tags: ["Admin"],
      inputStructure: "detailed",
      summary: "List all admin users (SUPER_ADMIN only)",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          role: z.enum(["ADMIN", "SUPER_ADMIN"]).optional(),
          search: z.string().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(userSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 🔍 GET ADMIN BY ID
   */
  getAdminById: oc
    .route({
      method: "GET",
      path: `${adminPath}/{id}`,
      tags: ["Admin"],
      inputStructure: "detailed",
      summary: "Get an admin by ID",
    })
    .input(
      z.object({
        params: z.object({ id: z.string().uuid() }),
      }),
    )
    .output(z.union([SuccessResponse(userSelectSchema), ErrorResponse])),

  /**
   * ❌ DELETE ADMIN
   */
  deleteAdmin: oc
    .route({
      method: "DELETE",
      path: `${adminPath}/{id}`,
      tags: ["Admin"],
      inputStructure: "detailed",
      summary: "Delete an admin account",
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
   * 📋 GET ADMIN LOGS
   */
  getLogs: oc
    .route({
      method: "GET",
      path: `${adminPath}/logs`,
      tags: ["Admin"],
      inputStructure: "detailed",
      summary: "Get admin activity logs",
    })
    .input(
      z.object({
        query: z.object({
          page: z.coerce.number().int().positive().default(1),
          limit: z.coerce.number().int().positive().max(100).default(10),
          adminId: z.string().uuid().optional(),
        }),
      }),
    )
    .output(
      z.union([
        SuccessResponse(
          z.object({
            items: z.array(logsSelectSchema),
            meta: PaginationMetaSchema,
          }),
        ),
        ErrorResponse,
      ]),
    ),

  /**
   * 📊 GET DASHBOARD STATS
   */
  getDashboardStats: oc
    .route({
      method: "GET",
      path: "/dashboard/stats",
      tags: ["Admin"],
      inputStructure: "detailed",
      summary: "Get dashboard statistics",
    })
    .input(z.object({}))
    .output(
      SuccessResponse(
        z.object({
          activeSessions: z.number(),
          revenueToday: z.number(),
          vouchersSoldToday: z.number(),
          recentLogs: z.array(logsSelectSchema),
        }),
      ),
    ),
});

