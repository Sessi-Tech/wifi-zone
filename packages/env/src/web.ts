import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  clientPrefix: "PUBLIC_",
  
  server: {},

  client: {
    PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
    PUBLIC_CAPTIVE_PORTAL_URL: z.string().url().default("http://localhost:3001"),
    PUBLIC_API_URL: z.string().url().default("http://localhost:8080"),
  },

  /**
   * What object holds the environment variables at runtime. This is usually
   * `process.env` or `import.meta.env`.
   */
  runtimeEnv: {
    PUBLIC_APP_URL: process.env.PUBLIC_APP_URL,
    PUBLIC_CAPTIVE_PORTAL_URL: process.env.PUBLIC_CAPTIVE_PORTAL_URL,
    PUBLIC_API_URL: process.env.PUBLIC_API_URL,
  },

  emptyStringAsUndefined: true,
});
