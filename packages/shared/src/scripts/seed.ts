import { db } from "../db";
import { adminUser, roleEnum } from "../schema/auth";
import { eq } from "drizzle-orm";
import { auth } from "@repo/auth";

// ✅ Type dérivé de l'enum → source de vérité unique
type SeedRole = (typeof roleEnum.enumValues)[number]; // "ADMIN" | "SUPER_ADMIN"

type SeedUser = {
  email: string;
  password: string;
  name: string;
  role: Extract<SeedRole, "ADMIN" | "SUPER_ADMIN">;
};

/**
 * Nettoie les variables d'environnement (supprime les guillemets)
 */
function cleanEnv(value: string): string {
  return value.replace(/^["'](.+)["']$/, "$1");
}

/**
 * Crée un utilisateur s'il n'existe pas
 * Met à jour les champs non liés à l'authentification sinon
 */
async function createUserIfNotExists(user: SeedUser): Promise<void> {
  try {
    const now = new Date();

    const existing = await db
      .select()
      .from(adminUser)
      .where(eq(adminUser.email, user.email))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(adminUser)
        .set({ name: user.name, role: user.role, updatedAt: now })
        .where(eq(adminUser.email, user.email));

      console.info(`User already exists, updated: ${user.email}`);
      return;
    }

    // Création via Better Auth (insère "user" par défaut, accepté par l'enum)
    await auth.api.signUpEmail({
      body: { email: user.email, password: user.password, name: user.name },
    });

    // Écrasement du rôle par défaut "user" → rôle admin cible
    await db
      .update(adminUser)
      .set({ role: user.role, emailVerified: true, updatedAt: now })
      .where(eq(adminUser.email, user.email));

    console.info(`User created: ${user.email}`);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error while processing user (${user.email}):`, message);
  }
}

/**
 * Point d'entrée du seed
 */
export async function run(): Promise<void> {
  console.info("Starting database seeding...");

  const defaultPassword = cleanEnv(process.env.P_TOKEN ?? "Admin123!");

  const users: SeedUser[] = [
    {
      email: "admin@admin.com",
      password: defaultPassword,
      name: "Administrator",
      role: "ADMIN",
    },
    {
      email: "super-admin@admin.com",
      password: defaultPassword,
      name: "Super Administrator",
      role: "SUPER_ADMIN",
    },
  ];

  for (const user of users) {
    await createUserIfNotExists(user);
  }

  console.info("Database seeding completed.");
}

run()
  .catch(console.error)
  .finally(() => process.exit(0));