import { db, adminUser, session, account, verification } from "@repo/shared";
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
  trustedOrigins: [env.PUBLIC_APP_URL],
  emailAndPassword: {
    enabled: true,
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      httpOnly: true,
      // In production, we should use secure cookies. 
      // For development over HTTP, we might need to disable this, 
      // but 'secure: true' usually requires HTTPS.
    },
  },
  plugins: [
    admin(),
    multiSession(),
    bearer(),
  ],
});
