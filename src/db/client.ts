import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleLocal } from "drizzle-orm/pglite";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export function createDatabase(url: string) {
  return drizzle(postgres(url, { max: 4, prepare: false, idle_timeout: 20 }), { schema });
}

export function createLocalDatabase(directory?: string) {
  return drizzleLocal(new PGlite(directory), { schema });
}

export type Database = ReturnType<typeof createDatabase> | ReturnType<typeof createLocalDatabase>;

const state = globalThis as typeof globalThis & { vibekitDb?: Database };

export function getDb() {
  if (state.vibekitDb) return state.vibekitDb;
  if (process.env.DATABASE_URL) {
    state.vibekitDb = createDatabase(process.env.DATABASE_URL);
  } else if (process.env.NODE_ENV === "development" || process.env.VIBEKIT_LOCAL_DB) {
    state.vibekitDb = createLocalDatabase(process.env.VIBEKIT_LOCAL_DB || ".data/postgres");
  } else {
    throw new Error("DATABASE_URL is required. Run npm run setup for local development.");
  }
  return state.vibekitDb;
}
