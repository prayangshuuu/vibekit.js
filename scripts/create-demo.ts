import { randomBytes } from "node:crypto";
import nextEnv from "@next/env";
import { z } from "zod";
import { createAuth } from "../src/auth/server";
import { createDatabase, createLocalDatabase } from "../src/db/client";

nextEnv.loadEnvConfig(process.cwd());
const { BETTER_AUTH_URL, BETTER_AUTH_SECRET, DATABASE_URL, VIBEKIT_DEMO_MODE } = process.env;
if (VIBEKIT_DEMO_MODE !== "true" || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET) {
  throw new Error("Set VIBEKIT_DEMO_MODE=true and the authentication variables to provision a demo account.");
}

const email = z.email().parse(process.argv[2]?.trim().toLowerCase());
const password = randomBytes(24).toString("base64url");
const db = DATABASE_URL ? createDatabase(DATABASE_URL) : createLocalDatabase(".data/postgres");
try {
  const auth = createAuth(db, { baseURL: BETTER_AUTH_URL, secret: BETTER_AUTH_SECRET, email: false });
  await auth.api.signUpEmail({ body: { email, password, name: "Demo user" } });
  console.log(`Demo email: ${email}\nTemporary password: ${password}`);
} finally {
  if ("end" in db.$client) await db.$client.end();
  else await db.$client.close();
}
