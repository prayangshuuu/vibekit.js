import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { migrateEmbeddedDatabase } from "./migrate-embedded";

await mkdir(".data", { recursive: true });
try {
  await writeFile(".env.local", `BETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}\nBETTER_AUTH_URL=http://localhost:3000\n`, {
    flag: "wx",
    mode: 0o600,
  });
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
}
await migrateEmbeddedDatabase(".data/postgres");
console.log("Run npm run dev and open http://localhost:3000.");
