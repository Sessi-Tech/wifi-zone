import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    BETTER_AUTH_SECRET: z.string().min(1).default("secret"),
    CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
    // Admin Auth Secret
    ADMIN_JWT_SECRET: z.string().min(1).default("super-secret-jwt-key"),
    // Payment Providers (Optional based on environment)
    MTN_MOMO_API_KEY: z.string().optional(),
    MTN_MOMO_API_SECRET: z.string().optional(),
    MOOV_MONEY_API_KEY: z.string().optional(),
    WAVE_API_KEY: z.string().optional(),
    // Mikrotik router integration
    MIKROTIK_HOST: z.string().optional(),
    MIKROTIK_USER: z.string().optional(),
    MIKROTIK_PASSWORD: z.string().optional(),
    MIKROTIK_PORT: z.coerce.number().default(8728), // Default API port
    PORT: z.coerce.number().default(4001),
    EXCEL_API_TOKEN: z.string().optional(),
    P_TOKEN: z.string().optional(),
  },
  
  /**
   * The prefix that client-side variables must have. This is routed to the
   * `clientPrefix` configuration property.
   */
  clientPrefix: "PUBLIC_",

  client: {
    PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  },

  /**
   * What object holds the environment variables at runtime. This is usually
   * `process.env` or `import.meta.env`.
   */
  runtimeEnv: process.env,

  /**
   * By default, this library will feed the environment variables directly to
   * the Zod validator.
   *
   * This means that if you have an empty string for a value that is supposed
   * to be a number (e.g. `PORT=` in a ".env" file), Zod will incorrectly flag
   * it as a type mismatch violation. Additionally, if you have an empty string
   * for a value that is supposed to be a string with a minimum length (e.g.
   * `MY_STRING=` with `z.string().min(1)`), Zod will incorrectly flag it as
   * a type mismatch, either.
   *
   * By setting this to `true`, the library will automatically convert empty
   * strings to `undefined` before routing them to the Zod validator.
   */
  emptyStringAsUndefined: true,
});
