import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { auditEvents, notifications, referralCodes, referralConversions } from "@/db/schema";
import { getSettings } from "./settings";

export async function referralStats(db: Database, userId: string) {
  await db.insert(referralCodes).values({ userId, code: randomBytes(9).toString("base64url") })
    .onConflictDoNothing({ target: referralCodes.userId });
  const [code] = await db.select().from(referralCodes).where(eq(referralCodes.userId, userId));
  const rows = await db.select({ status: referralConversions.status, reward: referralConversions.reward })
    .from(referralConversions).where(eq(referralConversions.referrerId, userId));
  return {
    code: code.code, url: `/r/${code.code}`, clicks: code.clicks, signups: rows.length,
    qualified: rows.filter(({ status }) => status === "qualified" || status === "rewarded").length,
    rewarded: rows.filter(({ status }) => status === "rewarded").length,
    points: rows.reduce((sum, row) => sum + row.reward, 0),
  };
}

export async function recordReferral(db: Database, userId: string, headers: Headers | undefined) {
  const code = headers?.get("cookie")?.match(/(?:^|;\s*)vibekit_ref=([A-Za-z0-9_-]{12})(?:;|$)/)?.[1];
  if (!code || !(await getSettings(db)).flags.referrals) return;
  const [owner] = await db.select().from(referralCodes).where(eq(referralCodes.code, code));
  if (!owner || owner.userId === userId) return;
  await db.insert(referralConversions).values({ referrerId: owner.userId, referredId: userId }).onConflictDoNothing();
}

export async function referralClick(db: Database, code: string) {
  const [row] = await db.update(referralCodes).set({ clicks: sql`${referralCodes.clicks} + 1` })
    .where(eq(referralCodes.code, code)).returning();
  return Boolean(row);
}

export async function reviewReferral(db: Database, adminId: string, id: string, decision: "approve" | "reject" | "reward") {
  const status = { approve: "qualified", reject: "rejected", reward: "rewarded" } as const;
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(referralConversions).where(eq(referralConversions.id, id)).for("update");
    if (!row || (decision === "reward" ? row.status !== "qualified" : row.status !== "pending")) return false;
    await tx.update(referralConversions).set({ status: status[decision], reward: decision === "reward" ? 1 : 0 })
      .where(eq(referralConversions.id, id));
    await tx.insert(auditEvents).values({ actorId: adminId, action: `referral.${decision}`, targetId: id });
    if (decision === "reward") await tx.insert(notifications).values({
      userId: row.referrerId, type: "referral.rewarded", title: "Referral reward earned",
      message: "A referral earned one reward point.", actionPath: "/referrals",
    });
    return true;
  });
}
