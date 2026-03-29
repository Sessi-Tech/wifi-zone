import { serve } from "@hono/node-server";
import { env } from "@repo/env/server";
import app from "./index.js";

const port = env.PORT;

console.log(`🚀 Server is running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});
