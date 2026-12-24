import { sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { rateLimit } from "@/db/schema";

export async function overLimit(db: Database, key: string, max: number, windowMs = 60_000) {
  const now = Date.now();
  const expired = now - windowMs;
  const [limit] = await db.insert(rateLimit).values({ id: crypto.randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({ target: rateLimit.key, set: {
      count: sql`case when ${rateLimit.lastRequest} < ${expired} then 1 else ${rateLimit.count} + 1 end`,
      lastRequest: sql`case when ${rateLimit.lastRequest} < ${expired} then ${now} else ${rateLimit.lastRequest} end`,
    } }).returning();
  return limit.count > max;
}
