// biome-ignore lint/correctness/noUnusedImports: This is needed to fix typescript ts(2742) and ts(7056)
import type * as OC from "@orpc/contract";
import { implement, ORPCError, onError, ValidationError } from "@orpc/server";

import type { Context } from "./context.js";
import { contract } from "@repo/shared";
import z from "zod";

export const implementation = implement(contract);

// export const o = os.$context<Context>()
export const o = implementation.$context<Context>();

export const publicProcedure = o.use(
  onError((error: any) => {
    if (error instanceof ORPCError && error.cause instanceof ValidationError) {
      console.error(
        error.cause.issues,
        "[ORPC] Error while processing request",
      );

      if (error.code === "BAD_REQUEST") {
        const zodError = new z.ZodError(
          error.cause.issues as z.ZodIssue[],
        );

        throw new ORPCError("INPUT_VALIDATION_FAILED", {
          status: 422,
          message: z.prettifyError(zodError),
          data: z.flattenError(zodError),
          cause: error.cause,
        });
      }

      if (error.code === "INTERNAL_SERVER_ERROR") {
        throw new ORPCError("OUTPUT_VALIDATION_FAILED", {
          cause: error.cause,
        });
      }
    }
  }),
);

const requireAuth = o.middleware(async ({ context, next }) => {
  if (!context.session?.user) {
    throw new ORPCError("UNAUTHORIZED");
  }
  return next({
    context: {
      session: context.session,
    },
  });
});

export const protectedProcedure = publicProcedure.use(requireAuth);
