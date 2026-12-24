import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { createLocalDatabase } from "@/db/client";
import { aiBudgets, articles, user, webhookAttempts, webhookDeliveries, webhookEndpoints } from "@/db/schema";
import { createPrompt, runAi } from "@/modules/platform/ai";
import { listContent } from "@/modules/platform/api";
import { createExport } from "@/modules/platform/privacy";
import { authenticateToken, issueToken, revokeToken } from "@/modules/platform/tokens";
import { createTicket } from "@/modules/tickets/service";
import { referralClick, referralStats, recordReferral, reviewReferral } from "@/modules/platform/referrals";
import { getSettings, saveSettings } from "@/modules/platform/settings";
import { runWebhooks, validateWebhookUrl, webhookSignature } from "@/modules/platform/webhooks";

const db = createLocalDatabase();
const owner = { id: "owner", role: "user", name: "Owner", email: "owner@example.test" } as const;
const other = { id: "other", role: "user", name: "Other", email: "other@example.test" } as const;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.insert(user).values([owner, other]);
});
afterAll(async () => db.$client.close());

it("stores only token digests and revokes scopes on removal", async () => {
  const token = await issueToken(db, owner.id, { name: "Ticket reader", abilities: ["tickets:read"] });
  expect(token?.token).toMatch(/^vk_/);
  const principal = await authenticateToken(db, `Bearer ${token?.token}`);
  expect(principal?.abilities).toEqual(["tickets:read"]);
  expect(principal?.user.id).toBe(owner.id);
  expect(await revokeToken(db, other.id, token!.id)).toBe(false);
  expect(await revokeToken(db, owner.id, token!.id)).toBe(true);
  expect(await authenticateToken(db, `Bearer ${token?.token}`)).toBeNull();
});

it("publishes only selected knowledge and records tracked referral rewards", async () => {
  const current = await getSettings(db);
  await saveSettings(db, owner.id, { ...current, flags: { ...current.flags, referrals: true, ai: true } });
  await db.insert(articles).values([
    { kind: "faq", slug: "published", category: "Account", title: "Password", body: "Known draft text", published: true },
    { kind: "faq", slug: "draft", category: "Account", title: "Password draft", body: "Private draft", published: false },
  ]);
  expect((await listContent(db, "faq", { q: "password" })).map((article) => article.slug)).toEqual(["published"]);
  const referral = await referralStats(db, owner.id);
  expect(await referralClick(db, referral.code)).toBe(true);
  await recordReferral(db, other.id, new Headers({ cookie: `vibekit_ref=${referral.code}` }));
  const { referralConversions } = await import("@/db/schema");
  const [conversion] = await db.select().from(referralConversions);
  expect(await reviewReferral(db, owner.id, conversion.id, "reward")).toBe(false);
  expect(await reviewReferral(db, owner.id, conversion.id, "approve")).toBe(true);
  expect(await reviewReferral(db, owner.id, conversion.id, "reward")).toBe(true);
  expect(await reviewReferral(db, owner.id, conversion.id, "reward")).toBe(false);
  expect(await referralStats(db, owner.id)).toMatchObject({ clicks: 1, signups: 1, rewarded: 1, points: 1 });
});

it("queues signed webhook events, blocks local targets and exports without credentials", async () => {
  const [endpoint] = await db.insert(webhookEndpoints).values({
    userId: owner.id, url: "https://example.test/hooks", signingSecret: "synthetic fixture", events: ["ticket.created"],
  }).returning();
  const ticket = await createTicket(db, owner, { subject: "Export test", body: "Sample reply" });
  const [queued] = await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.endpointId, endpoint.id));
  expect(queued).toMatchObject({ status: "queued", event: "ticket.created", payload: { ticket_id: ticket.id } });
  const send = vi.fn().mockResolvedValueOnce(503).mockResolvedValueOnce(204);
  await runWebhooks(db, send);
  expect((await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.id, queued.id)))[0]).toMatchObject({ status: "queued", attemptCount: 1 });
  await db.update(webhookDeliveries).set({ availableAt: new Date(0) }).where(eq(webhookDeliveries.id, queued.id));
  await runWebhooks(db, send);
  expect((await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.id, queued.id)))[0]).toMatchObject({ status: "succeeded", attemptCount: 2 });
  expect((await db.select().from(webhookAttempts).where(eq(webhookAttempts.deliveryId, queued.id))).map((row) => row.httpStatus)).toEqual([503, 204]);
  expect(webhookSignature("test-secret", 123, "{}")).not.toBe(webhookSignature("test-secret", 124, "{}"));
  await expect(validateWebhookUrl("https://127.0.0.1/")).rejects.toMatchObject({ code: "invalid_webhook_url" });
  const key = crypto.randomUUID();
  const exported = await createExport(db, owner.id, key);
  expect(await createExport(db, owner.id, key)).toEqual(exported);
  expect(await createExport(db, owner.id, crypto.randomUUID())).toBeNull();
  const { userExports } = await import("@/db/schema");
  const [row] = await db.select().from(userExports);
  expect(row.data).toMatchObject({ profile: { id: owner.id }, support: [{ id: ticket.id }] });
  expect(row.data).not.toHaveProperty("tokens");
});

it("preserves Gemini idempotency, charges provider usage once and uses account-local cache", async () => {
  await createPrompt(db, owner.id, { key: "help", title: "Help", model: "gemini-test", template: "Answer the question.", published: true });
  vi.stubEnv("GEMINI_API_KEY", "local-test-key");
  const request = vi.fn(async (url: string) => Response.json(url.endsWith(":countTokens") ? { totalTokens: 10 } : {
    candidates: [{ content: { parts: [{ text: "Generated answer" }] } }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
  }));
  vi.stubGlobal("fetch", request);
  try {
    const input = { prompt_key: "help", input: "How do I sign in?" };
    const key = crypto.randomUUID();
    const first = await runAi(db, owner.id, key, input);
    expect(first).toMatchObject({ status: "succeeded", inputTokens: 10, outputTokens: 5 });
    expect((await runAi(db, owner.id, key, input)).id).toBe(first.id);
    await expect(runAi(db, owner.id, key, { ...input, input: "Different" })).rejects.toMatchObject({ code: "idempotency_conflict" });
    expect(await runAi(db, owner.id, crypto.randomUUID(), input)).toMatchObject({ cacheHit: true });
    expect(request).toHaveBeenCalledTimes(2);
    expect(await runAi(db, other.id, crypto.randomUUID(), input)).toMatchObject({ cacheHit: false });
    expect(request).toHaveBeenCalledTimes(4);
    const [budget] = await db.select().from(aiBudgets).where(eq(aiBudgets.userId, owner.id));
    expect(budget).toMatchObject({ reserved: 0, used: 15 });
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
