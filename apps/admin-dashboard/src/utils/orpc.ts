import { createORPCClient, ORPCError, onError } from "@orpc/client";
import { DedupeRequestsPlugin } from "@orpc/client/plugins";
import type { ContractRouterClient } from "@orpc/contract";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { contract } from "@repo/shared";
import { toast } from "sonner";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { hasCodeAndCauseWithIssues } from "@/lib/utils";

/**
 * Safely parse a ZodError from unknown error
 */
function parseZodError(error: unknown): ZodError | null {
  if (!(error instanceof Error)) return null;

  try {
    const parsed = JSON.parse(error.message);
    return new ZodError(parsed);
  } catch {
    return null;
  }
}

/**
 * React Query Client
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: true,
      retry: (failureCount, error: any) => {
        // ❌ Ne pas retry si unauthorized ou forbidden
        if (
          error?.status === 401 ||
          error?.status === 403 ||
          error?.message?.includes("forbidden") ||
          error?.message?.includes("UNAUTHORIZED")
        ) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },

  queryCache: new QueryCache({
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Une erreur est survenue";

      toast.error(`Erreur: ${message}`, {
        action: {
          label: "Réessayer",
          onClick: () => {
            queryClient.invalidateQueries();
          },
        },
      });
    },
  }),

  mutationCache: new MutationCache({
    onError: (error: unknown) => {
      if (error instanceof Error) {
        // ✅ Gestion Zod
        const zodError = parseZodError(error);
        if (zodError) {
          toast.error(
            fromZodError(zodError, { maxIssuesInMessage: 2 }).message
          );
          return;
        }

        toast.error(error.message);
        return;
      }

      if (typeof error === "string") {
        toast.error(error);
        return;
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "message" in error
      ) {
        toast.error((error as { message: string }).message);
        return;
      }

      toast.error("Erreur inconnue");
    },
  }),
});

/**
 * Context pour fetch
 */
interface ClientContext {
  cache?: RequestCache;
}

/**
 * ORPC Link — Lien vers l'API backend via OpenAPI
 */
export const link = new OpenAPILink<ClientContext>(contract, {
  url: `${import.meta.env.VITE_SERVER_URL ?? "http://localhost:4001"}/api`,

  fetch: (url, options, opts) => {
    return fetch(url, {
      ...options,
      credentials: "include",
      cache: opts?.context?.cache,
    });
  },

  interceptors: [
    onError((error: any) => {
      // ✅ Gestion des erreurs de validation structurées ORPC
      if (hasCodeAndCauseWithIssues(error)) {
        if (error.code === "BAD_REQUEST") {
          const zodError = new ZodError(error.cause.issues);

          throw new ORPCError("INPUT_VALIDATION_FAILED", {
            status: 422,
            message: fromZodError(zodError).message,
            data: zodError.flatten(),
            cause: error.cause,
          });
        }

        if (error.code === "INTERNAL_SERVER_ERROR") {
          throw new ORPCError("OUTPUT_VALIDATION_FAILED", {
            message: "Erreur interne du serveur",
            cause: error.cause,
          });
        }
      }

      // 🔁 Toujours relancer l'erreur
      throw error;
    }),
  ],

  plugins: [
    new DedupeRequestsPlugin({
      filter: ({ request }) => request.method === "GET",

      groups: [
        {
          condition: ({ context }) => context?.cache === "force-cache",
          context: { cache: "force-cache" },
        },
        {
          condition: () => true,
          context: {},
        },
      ],
    }),
  ],
});

/**
 * ORPC Client — Typé sur le contract partagé (pas le router serveur)
 */
const client = createORPCClient<ContractRouterClient<typeof contract>>(link);

/**
 * Utils Tanstack Query — Hooks générés automatiquement depuis le contract
 */
export const orpc = createTanstackQueryUtils(client);