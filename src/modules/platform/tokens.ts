import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { apiTokens, auditEvents, user } from "@/db/schema";

export const scopes = ["profile:read", "tickets:read", "tickets:write", "webhooks:read", "ai:read", "ai:run"] as const;
export const tokenInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  abilities: z.array(z.enum(scopes)).min(1).max(scopes.length),
  expires_at: z.iso.datetime({ offset: true }).optional(),
});

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const fields = {
  id: apiTokens.id, name: apiTokens.name, abilities: apiTokens.abilities,
  expires_at: apiTokens.expiresAt, last_used_at: apiTokens.lastUsedAt, created_at: apiTokens.createdAt,
};

export function listTokens(db: Database, userId: string) {
  return db.select(fields).from(apiTokens).where(eq(apiTokens.userId, userId)).orderBy(desc(apiTokens.createdAt)).limit(100);
}

export async function issueToken(db: Database, userId: string, input: z.infer<typeof tokenInput>) {
  const token = `vk_${randomBytes(32).toString("base64url")}`;
  const expiresAt = input.expires_at ? new Date(input.expires_at) : new Date(Date.now() + 90 * 86400_000);
  if (expiresAt <= new Date() || expiresAt.getTime() > Date.now() + 366 * 86400_000) return null;
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(apiTokens).values({ userId, name: input.name, digest: digest(token), abilities: [...new Set(input.abilities)], expiresAt }).returning();
    await tx.insert(auditEvents).values({ actorId: userId, targetId: row.id, action: "token.created" });
    return { id: row.id, name: row.name, abilities: row.abilities, expires_at: row.expiresAt, created_at: row.createdAt, last_used_at: row.lastUsedAt, token };
  });
}

export async function revokeToken(db: Database, userId: string, id: string) {
  return db.transaction(async (tx) => {
    const [row] = await tx.delete(apiTokens).where(and(eq(apiTokens.id, id), eq(apiTokens.userId, userId))).returning();
    if (row) await tx.insert(auditEvents).values({ actorId: userId, targetId: id, action: "token.revoked" });
    return Boolean(row);
  });
}

export async function authenticateToken(db: Database, authorization: string) {
  const match = /^Bearer (vk_[A-Za-z0-9_-]{43})$/i.exec(authorization);
  if (!match) return null;
  const [row] = await db.select({
    id: apiTokens.id, abilities: apiTokens.abilities,
    user: { id: user.id, email: user.email, emailVerified: user.emailVerified, name: user.name, role: user.role, twoFactorEnabled: user.twoFactorEnabled, banned: user.banned },
  }).from(apiTokens).innerJoin(user, eq(apiTokens.userId, user.id))
    .where(and(eq(apiTokens.digest, digest(match[1])), gt(apiTokens.expiresAt, new Date()), isNull(user.demoWorkspace)));
  if (!row || row.user.banned) return null;
  await db.update(apiTokens).set({ lastUsedAt: new Date() }).where(eq(apiTokens.id, row.id));
  return row;
}
