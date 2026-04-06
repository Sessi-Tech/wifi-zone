import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: `${import.meta.env.VITE_SERVER_URL ?? "http://localhost:4001"}/api/auth`,
});

export const {
  signIn,
  signOut,
  signUp,
  useSession,
} = authClient;
