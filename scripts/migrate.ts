import nextEnv from "@next/env";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDatabase } from "../src/db/client";
import { migrateEmbeddedDatabase } from "./migrate-embedded";

const options = { migrationsFolder: "./drizzle" };

nextEnv.loadEnvConfig(process.cwd());

if (process.env.DATABASE_URL) {
  const db = createDatabase(process.env.DATABASE_URL);
  try {
    await migrate(db, options);
  } finally {
    await db.$client.end();
  }
} else {
  await migrateEmbeddedDatabase(process.env.VIBEKIT_LOCAL_DB || ".data/postgres");
}
console.log("Database migrations applied.");
