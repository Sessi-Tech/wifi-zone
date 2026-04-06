import { adminUser, session, account, verification } from "@repo/shared";
import { db } from "@repo/shared/db";

import { env } from "@repo/env";
import { betterAuth } from "better-auth";
import { admin, multiSession, bearer } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: adminUser,
      session,
      account,
      verification,
    },
  }),
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.CORS_ORIGIN, env.PUBLIC_APP_URL],
  emailAndPassword: {
    enabled: true,
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      httpOnly: true,
    },
  },
  plugins: [
    admin(),
    multiSession(),
    bearer(),
  ],
});
