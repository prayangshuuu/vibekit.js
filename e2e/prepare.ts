import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createAuth } from "../src/auth/server";
import { createLocalDatabase } from "../src/db/client";
import { createTestAdmin } from "../tests/fixtures";

const { VIBEKIT_LOCAL_DB, VIBEKIT_E2E_DIR, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
if (!VIBEKIT_LOCAL_DB || !VIBEKIT_E2E_DIR || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET) {
  throw new Error("Run the browser tests through Playwright.");
}
const db = createLocalDatabase(VIBEKIT_LOCAL_DB);
try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const auth = createAuth(db, { baseURL: BETTER_AUTH_URL, secret: BETTER_AUTH_SECRET, email: false });
  const { key } = await createTestAdmin(db, auth, "admin@example.test");
  await writeFile(join(VIBEKIT_E2E_DIR, "admin-totp"), key, { mode: 0o600 });
} finally {
  await db.$client.close();
}
