import nextEnv from "@next/env";
import { eq } from "drizzle-orm";
import { createDatabase, createLocalDatabase } from "../src/db/client";
import { auditEvents, session, user } from "../src/db/schema";

nextEnv.loadEnvConfig(process.cwd());
const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Usage: npm run admin:grant -- you@example.com");

const remote = process.env.DATABASE_URL;
const db = remote ? createDatabase(remote) : createLocalDatabase(".data/postgres");
try {
  await db.transaction(async (tx) => {
    const [target] = await tx.select().from(user).where(eq(user.email, email)).for("update");
    if (!target) throw new Error("Create the account before granting admin access.");
    if (!target.twoFactorEnabled || (remote && process.env.VIBEKIT_DEMO_MODE !== "true" && !target.emailVerified)) {
      throw new Error("The account needs two-factor authentication and, on a hosted database, verified email.");
    }
    if (target.role === "admin") return;
    await tx.update(user).set({ role: "admin", updatedAt: new Date() }).where(eq(user.id, target.id));
    await tx.delete(session).where(eq(session.userId, target.id));

    await tx.insert(auditEvents).values({ action: "user.admin_granted", targetId: target.id });
  });
  console.log("Admin access is ready.");
} finally {
  if ("end" in db.$client) await db.$client.end();
  else await db.$client.close();
}
