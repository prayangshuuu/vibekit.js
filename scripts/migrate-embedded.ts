import { migrate } from "drizzle-orm/pglite/migrator";
import { createLocalDatabase } from "../src/db/client";

export async function migrateEmbeddedDatabase(directory: string) {
  const db = createLocalDatabase(directory);
  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
  } finally {
    await db.$client.close();
  }
}
