import { run as runClearDb } from "./clear-db";
import { run as runSeed } from "./seed";
import { execSync } from "node:child_process";

async function setup() {
  console.info("Starting full database setup...");

  // 1. Clear database
  await runClearDb();

  // 2. Apply migrations (Drizzle)
  console.info("Applying database schema...");
  execSync("pnpm db:push", { stdio: "inherit" });

  // 3. Seed
  console.info("Seeding database...");
  await runSeed();

  console.info("Database setup completed successfully.");
}

setup().catch((error) => {
  console.error("Setup failed:", error);
  process.exit(1);
});