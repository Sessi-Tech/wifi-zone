import { auth } from "./index.js";

async function seed() {
  console.log("Seeding database...");
  try {
    const response = await auth.api.signUpEmail({
      body: {
        email: "admin@admin.com",
        password: "password123",
        name: "Admin"
      },
      headers: new Headers()
    } as any);
    
    console.log("✅ Admin user created successfully:", response);
  } catch (error: any) {
    if (error?.message?.includes("already exists") || error?.body?.message?.includes("already exists")) {
        console.log("ℹ️ Admin already exists.");
    } else {
        console.error("❌ Seeding failed:", error);
    }
  }
  process.exit(0);
}

seed();
