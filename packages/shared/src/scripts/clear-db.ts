import { sql } from "drizzle-orm";
import { db } from "../db";

/**
 * Reset complet de la base de données (DEV ONLY)
 * Supprime et recrée le schema public
 */
export async function run(options?: { force?: boolean }) {
  const isProd = process.env.NODE_ENV === "production";

  console.info("Starting database cleanup...");

  // Protection contre exécution en production
  if (isProd && !options?.force) {
    throw new Error(
      "Refusing to run database cleanup in production. Use { force: true } if you really know what you're doing."
    );
  }

  try {
    const startTime = Date.now();

    // Suppression et recréation du schema
    await db.execute(sql`DROP SCHEMA IF EXISTS public CASCADE;`);
    await db.execute(sql`CREATE SCHEMA public;`);

    // Restaurer les permissions par défaut
    await db.execute(sql`GRANT ALL ON SCHEMA public TO public;`);

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.info("Database successfully reset.");
    console.info(`Completed in ${duration}s`);
  } catch (error) {
    console.error("Database cleanup failed:", error);

    // S'assurer que les contraintes sont réactivées
    try {
      await db.execute(sql`SET session_replication_role = 'origin';`);
    } catch {}

    throw error;
  }
}