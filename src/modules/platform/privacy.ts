import { and, desc, eq, gt, lt } from "drizzle-orm";
import type { Database } from "@/db/client";
import { auditEvents, aiRuns, notifications, passkey, referralConversions, session, ticketMessages, tickets, user, userExports } from "@/db/schema";

const exportFields = { id: userExports.id, created_at: userExports.createdAt, expires_at: userExports.expiresAt };
export async function listExports(db: Database, owner: string) {
  const rows = await db.select(exportFields).from(userExports).where(and(eq(userExports.userId, owner), gt(userExports.expiresAt, new Date())))
    .orderBy(desc(userExports.createdAt)).limit(100);
  return rows.map((row) => ({ ...row, status: "ready" }));
}

export async function createExport(db: Database, owner: string, key: string) {
  return db.transaction(async (tx) => {
    // Serialize export creation for this account without locking other accounts.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, owner)).for("update");
    await tx.delete(userExports).where(and(eq(userExports.userId, owner), lt(userExports.expiresAt, new Date())));
    const [existing] = await tx.select(exportFields).from(userExports).where(and(eq(userExports.userId, owner), eq(userExports.requestKey, key)));
    if (existing) return { ...existing, status: "ready" };
    const [recent] = await tx.select({ id: userExports.id }).from(userExports)
      .where(and(eq(userExports.userId, owner), gt(userExports.createdAt, new Date(Date.now() - 86400_000))));
    if (recent) return null;
    const [profile] = await tx.select({ id: user.id, name: user.name, email: user.email, created_at: user.createdAt }).from(user).where(eq(user.id, owner));
    const support = await tx.select({ id: tickets.id, subject: tickets.subject, status: tickets.status, created_at: tickets.createdAt })
      .from(tickets).where(eq(tickets.ownerId, owner));
    const messages = await tx.select({ ticket_id: ticketMessages.ticketId, body: ticketMessages.body, created_at: ticketMessages.createdAt })
      .from(ticketMessages).innerJoin(tickets, eq(ticketMessages.ticketId, tickets.id)).where(eq(tickets.ownerId, owner));
    const data = {
      profile, support, messages,
      sessions: await tx.select({ id: session.id, ip_address: session.ipAddress, user_agent: session.userAgent, created_at: session.createdAt, expires_at: session.expiresAt })
        .from(session).where(eq(session.userId, owner)),
      passkeys: await tx.select({ id: passkey.id, name: passkey.name, created_at: passkey.createdAt }).from(passkey).where(eq(passkey.userId, owner)),
      notifications: await tx.select().from(notifications).where(eq(notifications.userId, owner)),
      ai_runs: await tx.select({ id: aiRuns.id, input: aiRuns.input, result: aiRuns.result, created_at: aiRuns.createdAt })
        .from(aiRuns).where(eq(aiRuns.userId, owner)),
      referrals: await tx.select({ status: referralConversions.status, points: referralConversions.reward, created_at: referralConversions.createdAt })
        .from(referralConversions).where(eq(referralConversions.referrerId, owner)),
    };
    const [row] = await tx.insert(userExports).values({ userId: owner, requestKey: key, data, expiresAt: new Date(Date.now() + 7 * 86400_000) }).returning();
    await tx.insert(auditEvents).values({ actorId: owner, targetId: row.id, action: "privacy.exported" });
    return { id: row.id, created_at: row.createdAt, expires_at: row.expiresAt, status: "ready" };
  });
}
