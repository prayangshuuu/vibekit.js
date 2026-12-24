import { and, asc, desc, eq, gt, ilike, isNull, or } from "drizzle-orm";
import { z } from "zod";
import type { getAuth } from "@/auth/server";
import type { Database } from "@/db/client";
import {
  aiPrompts, aiRuns, articles, auditEvents, notifications, referralConversions, session, user, userExports,
  webhookAttempts, webhookDeliveries, webhookEndpoints,
} from "@/db/schema";
import { canAdminister, type Actor } from "@/modules/tickets/service";
import { confirmIdentity, credentialInput } from "@/auth/security";
import { overLimit } from "./rate";
import { ApiError, missing } from "./errors";
import { getSettings, saveSettings } from "./settings";
import { issueToken, listTokens, revokeToken, tokenInput } from "./tokens";
import { createExport, listExports } from "./privacy";
import { referralStats, reviewReferral } from "./referrals";
import { createPrompt, promptInput, runAi, runInput } from "./ai";
import { newWebhookSecret, validateWebhookUrl, webhookFields, webhookInput } from "./webhooks";

type Session = NonNullable<Awaited<ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>>>;
type Identity = Actor & { banned?: boolean | null };
type Context = {
  db: Database; path: string[]; request: Request;
  session: Session | null; actor?: Identity; token?: string[];
  body: () => Promise<unknown>;
  success: (data: unknown, status?: number, headers?: Record<string, string>) => Response;
};

const uuid = (value: string | undefined) => z.uuid().safeParse(value).success;
const pathOf = (value: string | undefined) => typeof value === "string" && /^[\w-]{1,100}$/.test(value);
const empty = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export function requireAbility(token: string[] | undefined, ability: string) {
  if (token && !token.includes(ability)) throw new ApiError(403, "forbidden", "This token lacks the required scope.");
}

async function sudo(db: Database, context: Session | null, token?: string[]) {
  if (!context || token || context.user.demoWorkspace || context.session.impersonatedBy) {
    throw new ApiError(403, "forbidden", "A personal browser session is required.");
  }
  const [row] = await db.select({ until: session.sudoUntil }).from(session).where(eq(session.id, context.session.id));
  if (!row?.until || row.until <= new Date()) throw new ApiError(403, "sudo_required", "Verify your identity to continue.");
}

export function listContent(db: Database, kind: "faq" | "knowledge", { q, category, action }: { q?: string; category?: string; action?: string } = {}) {
  return db.select({
    id: articles.id, slug: articles.slug, title: articles.title, body: articles.body, category: articles.category, updated_at: articles.updatedAt,
  }).from(articles).where(and(eq(articles.kind, kind), eq(articles.published, true),
    action ? eq(articles.slug, action) : undefined, category ? eq(articles.category, category) : undefined,
    q ? or(ilike(articles.title, `%${q}%`), ilike(articles.body, `%${q}%`)) : undefined,
  )).orderBy(asc(articles.title)).limit(100);
}

export async function publicPlatform(db: Database, path: string[], request: Request) {
  if (request.method !== "GET") return;
  const [resource, action, ...rest] = path;
  if (rest.length) return;
  if (resource === "branding" && !action) {
    const data = await getSettings(db);
    return { name: data.name, tagline: data.tagline, logo_url: data.logo_url, announcement: data.announcement, modules: data.flags };
  }
  if (resource !== "faq" && resource !== "knowledge") return;
  const kind = resource === "faq" ? "faq" : "knowledge";
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.slice(0, 160);
  const category = url.searchParams.get("category")?.slice(0, 100);
  if (action === "categories") {
    const rows = await db.selectDistinct({ title: articles.category }).from(articles).where(and(eq(articles.kind, kind), eq(articles.published, true))).orderBy(asc(articles.category));
    return rows.map(({ title }) => ({ title, slug: title }));
  }
  if (action && !pathOf(action)) missing();
  const rows = await listContent(db, kind, { q, category, action });
  if (action && !rows[0]) missing();
  return action ? rows[0] : rows;
}

export async function platformApi(ctx: Context) {
  const { db, request, actor, body, success, token } = ctx;
  const method = request.method;
  const [resource, id, action, child, operation, ...rest] = ctx.path;
  if (rest.length || !actor) return;
  const owner = actor.id;
  const sessionOnly = () => {
    if (token || !ctx.session || actor.demoWorkspace) throw new ApiError(403, "forbidden", "A personal browser session is required.");
  };
  const key = () => z.uuid().parse(request.headers.get("idempotency-key"));

  if (resource === "auth" && (id === "mfa" || id === "sudo") && !action && method === "POST") {
    sessionOnly();
    if (await overLimit(db, `${id}:${ctx.session!.session.id}`, 5)) {
      throw new ApiError(429, "rate_limited", "Wait a minute and try again.");
    }
    if (!await confirmIdentity(request.headers, credentialInput.parse(await body()), id)) {
      throw new ApiError(403, "challenge_invalid", "The password or verification code was not accepted.");
    }
    return success({ verified: true });
  }

  if (resource === "me" && id === "sessions" && !child) {
    sessionOnly();
    if (!action && method === "GET") {
      const rows = await db.select({ id: session.id, ip_address: session.ipAddress, user_agent: session.userAgent, last_active_at: session.updatedAt, expires_at: session.expiresAt })
        .from(session).where(and(eq(session.userId, owner), gt(session.expiresAt, new Date()))).orderBy(desc(session.updatedAt)).limit(100);
      return success(rows.map((row) => ({ ...row, current: row.id === ctx.session?.session.id })));
    }
    if (action && method === "DELETE") {
      await sudo(db, ctx.session, token);
      await db.delete(session).where(and(eq(session.userId, owner), eq(session.id, action)));
      return empty();
    }
  }

  if (resource === "me" && id === "tokens" && !child) {
    sessionOnly();
    if (!action && method === "GET") return success(await listTokens(db, owner));
    await sudo(db, ctx.session, token);
    if (!action && method === "POST") {
      const result = await issueToken(db, owner, tokenInput.parse(await body()));
      if (!result) throw new ApiError(422, "invalid_expiration", "Choose an expiration within the next year.");
      return success(result, 201);
    }
    if (uuid(action) && method === "DELETE") {
      if (!await revokeToken(db, owner, action!)) missing();
      return empty();
    }
  }

  if (resource === "me" && id === "exports" && !operation) {
    sessionOnly();
    if (!action && method === "GET") return success(await listExports(db, owner));
    await sudo(db, ctx.session, token);
    if (!action && method === "POST") {
      const row = await createExport(db, owner, key());
      if (!row) throw new ApiError(429, "rate_limited", "You can create one export each day.");
      return success(row, 201);
    }
    if (uuid(action) && child === "download" && method === "GET") {
      const [row] = await db.select().from(userExports).where(and(eq(userExports.id, action!), eq(userExports.userId, owner), gt(userExports.expiresAt, new Date())));
      if (!row) missing();
      return Response.json(row.data, { headers: {
        "Cache-Control": "no-store", "Content-Disposition": 'attachment; filename="vibekit-export.json"',
      } });
    }
  }

  if (resource === "notifications" && !action) {
    sessionOnly();
    const where = and(eq(notifications.userId, owner), new URL(request.url).searchParams.get("unread") === "true" ? isNull(notifications.readAt) : undefined);
    if (!id && method === "GET") return success(await db.select().from(notifications).where(where).orderBy(desc(notifications.createdAt)).limit(100));
    if ((id === "read-all" && method === "POST") || (uuid(id) && method === "PATCH")) {
      if (method === "PATCH") z.strictObject({ read: z.literal(true) }).parse(await body());
      await db.update(notifications).set({ readAt: new Date() }).where(and(where, id !== "read-all" ? eq(notifications.id, id!) : undefined, isNull(notifications.readAt)));
      return empty();
    }
  }

  if (resource === "referrals" && id === "me" && !action && method === "GET") {
    sessionOnly();
    if (!(await getSettings(db)).flags.referrals) missing();
    return success(await referralStats(db, owner));
  }

  if (resource === "ai" && (id === "runs" || id === "prompts") && !child) {
    if (actor.demoWorkspace || !(await getSettings(db)).flags.ai) missing();
    requireAbility(token, method === "GET" ? "ai:read" : "ai:run");
    if (id === "prompts" && !action && method === "GET") {
      const rows = await db.selectDistinctOn([aiPrompts.key], { key: aiPrompts.key, title: aiPrompts.title, version: aiPrompts.version })
        .from(aiPrompts).where(eq(aiPrompts.published, true)).orderBy(asc(aiPrompts.key), desc(aiPrompts.version));
      return success(rows);
    }
    if (id === "runs") {
      if (!action && method === "POST") {
        const row = await runAi(db, owner, key(), runInput.parse(await body()));
        return success(row, row.status === "running" ? 202 : 201, { Location: `/api/v1/ai/runs/${row.id}` });
      }
      if (method === "GET" && (!action || uuid(action))) {
        const rows = await db.select().from(aiRuns).where(and(eq(aiRuns.userId, owner), action ? eq(aiRuns.id, action) : undefined))
          .orderBy(desc(aiRuns.createdAt)).limit(50);
        if (action && !rows[0]) missing();
        return success(action ? rows[0] : rows);
      }
    }
  }

  if (resource === "webhooks") {
    if (actor.demoWorkspace) missing();
    requireAbility(token, "webhooks:read");
    if (!id && method === "GET") return success(await db.select(webhookFields).from(webhookEndpoints).where(eq(webhookEndpoints.userId, owner)).limit(100));
    if (!id && method === "POST") {
      await sudo(db, ctx.session, token);
      const input = webhookInput.parse(await body());
      await validateWebhookUrl(input.url);
      const { secret, encrypted } = newWebhookSecret();
      return db.transaction(async (tx) => {
        const [row] = await tx.insert(webhookEndpoints).values({
          userId: owner, url: input.url, events: input.subscribed_events, enabled: input.enabled, signingSecret: encrypted,
        }).returning();
        await tx.insert(auditEvents).values({ actorId: owner, action: "webhook.created", targetId: row.id });
        return success({ id: row.id, url: row.url, subscribed_events: row.events, enabled: row.enabled, signing_secret: secret }, 201);
      });
    }
    if (!uuid(id)) missing();
    const owned = and(eq(webhookEndpoints.id, id!), eq(webhookEndpoints.userId, owner));
    const [endpoint] = await db.select(webhookFields).from(webhookEndpoints).where(owned);
    if (!endpoint) missing();
    if (action === "deliveries") {
      const scoped = and(eq(webhookDeliveries.endpointId, id!), child && uuid(child) ? eq(webhookDeliveries.id, child) : undefined);
      if (child && !uuid(child)) missing();
      if (method === "GET" && !operation) {
        const rows = await db.select({ id: webhookDeliveries.id, event: webhookDeliveries.event, status: webhookDeliveries.status,
          attempt_count: webhookDeliveries.attemptCount, created_at: webhookDeliveries.createdAt }).from(webhookDeliveries)
          .where(scoped).orderBy(desc(webhookDeliveries.createdAt)).limit(100);
        if (child && !rows[0]) missing();
        if (!child) return success(rows);
        return success({ ...rows[0], attempts: await db.select().from(webhookAttempts).where(eq(webhookAttempts.deliveryId, child)).orderBy(asc(webhookAttempts.number)) });
      }
      if (child && operation === "retry" && method === "POST") {
        await sudo(db, ctx.session, token);
        const [row] = await db.update(webhookDeliveries).set({ status: "queued", availableAt: new Date() })
          .where(and(scoped, eq(webhookDeliveries.status, "failed"))).returning();
        if (!row) throw new ApiError(409, "state_conflict", "Only failed deliveries can be retried.");
        return success({ id: row.id, status: row.status }, 202);
      }
    }
    if (!child && ((action === "rotate-secret" && method === "POST") || (!action && (method === "DELETE" || method === "PATCH")))) {
      await sudo(db, ctx.session, token);
      return db.transaction(async (tx) => {
        if (method === "DELETE") {
          await tx.delete(webhookEndpoints).where(owned);
          await tx.insert(auditEvents).values({ actorId: owner, action: "webhook.deleted", targetId: id });
          return empty();
        }
        const input = method === "PATCH" ? webhookInput.partial().parse(await body()) : undefined;
        if (input?.url) await validateWebhookUrl(input.url);
        const key = action ? newWebhookSecret() : undefined;
        const [row] = await tx.update(webhookEndpoints).set({
          ...(key ? { signingSecret: key.encrypted } : {}),
          ...(input ? { url: input.url ?? endpoint.url, events: input.subscribed_events ?? endpoint.subscribed_events, enabled: input.enabled ?? endpoint.enabled } : {}),
        }).where(owned).returning();
        if (!row) missing();
        await tx.insert(auditEvents).values({ actorId: owner, action: action ? "webhook.secret_rotated" : "webhook.updated", targetId: id });
        return success({ id: row.id, url: row.url, subscribed_events: row.events, enabled: row.enabled, ...(key ? { signing_secret: key.secret } : {}) });
      });
    }
  }

  if (resource === "admin" && ["settings", "content", "prompts", "referrals", "users"].includes(id ?? "")) {
    sessionOnly();
    if (!canAdminister(actor)) throw new ApiError(403, "forbidden", "Administrator access required.");
    if (method !== "GET") await sudo(db, ctx.session, token);
    if (id === "settings" && !action) {
      if (method === "GET") return success(await getSettings(db));
      if (method === "PATCH") return success(await saveSettings(db, owner, await body()));
    }
    if (id === "content" && !child) {
      if (!action && method === "GET") return success(await db.select().from(articles).orderBy(desc(articles.updatedAt)).limit(100));
      if (method === "POST" && !action || method === "PATCH" && uuid(action)) {
        const content = z.strictObject({
          kind: z.enum(["faq", "knowledge"]), slug: z.string().regex(/^[a-z0-9-]{1,100}$/), title: z.string().trim().min(1).max(200),
          category: z.string().trim().min(1).max(100), body: z.string().trim().min(1).max(32000), published: z.boolean(),
        }).parse(await body());
        return db.transaction(async (tx) => {
          const [row] = action
            ? await tx.update(articles).set({ ...content, updatedAt: new Date() }).where(eq(articles.id, action)).returning()
            : await tx.insert(articles).values(content).onConflictDoNothing().returning();
          if (!row) throw new ApiError(409, "state_conflict", "The article already exists or is no longer available.");
          await tx.insert(auditEvents).values({ actorId: owner, action: action ? "content.updated" : "content.created", targetId: row.id });
          return success(row, action ? 200 : 201);
        });
      }
    }
    if (id === "prompts" && !action) {
      if (method === "GET") return success(await db.select().from(aiPrompts).orderBy(desc(aiPrompts.createdAt)).limit(100));
      if (method === "POST") return success(await createPrompt(db, owner, promptInput.parse(await body())), 201);
    }
    if (id === "referrals" && !operation) {
      if (!action && method === "GET") return success(await db.select().from(referralConversions).orderBy(desc(referralConversions.createdAt)).limit(100));
      if (uuid(action) && child === "review" && method === "POST") {
        const { decision } = z.strictObject({ decision: z.enum(["approve", "reject", "reward"]) }).parse(await body());
        if (!await reviewReferral(db, owner, action!, decision)) throw new ApiError(409, "state_conflict", "This referral cannot make that transition.");
        return empty();
      }
    }
    if (id === "users" && !operation) {
      if (!action && method === "GET") return success(await db.select({
        id: user.id, name: user.name, email: user.email, role: user.role, banned: user.banned, verified: user.emailVerified,
      }).from(user).where(isNull(user.demoWorkspace)).orderBy(desc(user.createdAt)).limit(100));
      if (action && child === "actions" && method === "POST") {
        if (action === owner) throw new ApiError(403, "forbidden", "You cannot change your own account here.");
        const data = z.strictObject({
          action: z.enum(["ban", "reactivate", "verify_email", "revoke_sessions", "set_role"]),
          reason: z.string().trim().min(1).max(300), role: z.enum(["user", "admin"]).optional(),
        }).parse(await body());
        await db.transaction(async (tx) => {
          const [target] = await tx.select().from(user).where(and(eq(user.id, action), isNull(user.demoWorkspace))).for("update");
          if (!target) missing();
          if (data.action === "set_role" && (!data.role || data.role === "admin" && (!target.twoFactorEnabled || !target.emailVerified))) {
            throw new ApiError(422, "validation_failed", "The account must verify email and enable TOTP before becoming an admin.");
          }
          const changes = data.action === "ban" ? { banned: true, banReason: data.reason }
            : data.action === "reactivate" ? { banned: false, banReason: null, banExpires: null }
            : data.action === "verify_email" ? { emailVerified: true }
            : data.action === "set_role" ? { role: data.role } : undefined;
          if (changes) await tx.update(user).set(changes).where(eq(user.id, action));
          if (["ban", "revoke_sessions", "set_role"].includes(data.action)) await tx.delete(session).where(eq(session.userId, action));
          await tx.insert(auditEvents).values({ actorId: owner, action: `user.${data.action}`, targetId: action });
        });
        return empty();
      }
    }
  }
}
