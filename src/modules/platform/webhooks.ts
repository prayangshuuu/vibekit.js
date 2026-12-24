import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { and, asc, eq, inArray, lte } from "drizzle-orm";
import ipaddr from "ipaddr.js";
import { z } from "zod";
import type { Database } from "@/db/client";
import { webhookAttempts, webhookDeliveries, webhookEndpoints } from "@/db/schema";
import { ApiError } from "./errors";

export const webhookEvents = ["ticket.created", "ticket.replied", "ticket.closed", "ticket.status_changed"] as const;
export const webhookInput = z.strictObject({
  url: z.url({ protocol: /^https$/ }).max(2048),
  subscribed_events: z.array(z.enum(webhookEvents)).min(1).max(webhookEvents.length),
  enabled: z.boolean().default(true),
});

export const webhookFields = {
  id: webhookEndpoints.id, url: webhookEndpoints.url, subscribed_events: webhookEndpoints.events,
  enabled: webhookEndpoints.enabled, created_at: webhookEndpoints.createdAt,
};

function encryptionKey() {
  const secret = process.env.WEBHOOK_ENCRYPTION_KEY || process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configure a webhook encryption key.");
  return createHash("sha256").update("vibekit webhook storage\0").update(secret).digest();
}

export function newWebhookSecret() {
  const secret = `whsec_${randomBytes(32).toString("base64url")}`;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret), cipher.final()]);
  return { secret, encrypted: Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url") };
}

function revealSecret(encrypted: string) {
  const packed = Buffer.from(encrypted, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), packed.subarray(0, 12));
  decipher.setAuthTag(packed.subarray(12, 28));
  return Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]).toString();
}

export function webhookSignature(secret: string, timestamp: number, body: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

async function destination(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.hash ||
      (url.port && url.port !== "443") || !url.hostname.includes(".") || ipaddr.isValid(url.hostname)) {
    throw new ApiError(422, "invalid_webhook_url", "Use a public HTTPS hostname on port 443.");
  }
  const records = await lookup(url.hostname, { all: true });
  if (!records.length || records.some(({ address }) => ipaddr.process(address).range() !== "unicast")) {
    throw new ApiError(422, "invalid_webhook_url", "The webhook hostname must resolve only to public addresses.");
  }
  return { url, address: records[0].address };
}

export async function validateWebhookUrl(url: string) {
  try { await destination(url); }
  catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(422, "invalid_webhook_url", "The webhook hostname could not be resolved.");
  }
}

async function deliver(endpoint: typeof webhookEndpoints.$inferSelect, delivery: typeof webhookDeliveries.$inferSelect) {
  const { url, address } = await destination(endpoint.url);
  const body = JSON.stringify({ id: delivery.id, event: delivery.event, created_at: delivery.createdAt, data: delivery.payload });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = webhookSignature(revealSecret(endpoint.signingSecret), timestamp, body);
  return new Promise<number>((resolve, reject) => {
    const outgoing = request({
      hostname: address, servername: url.hostname, port: 443,
      path: url.pathname + url.search, method: "POST", signal: AbortSignal.timeout(5000), agent: false,
      headers: {
        Host: url.host, "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body),
        "X-Vibekit-Delivery": delivery.id, "X-Vibekit-Timestamp": String(timestamp), "X-Vibekit-Signature": `sha256=${signature}`,
      },
    }, (response) => {
      resolve(response.statusCode ?? 0);
      response.destroy();
    });
    outgoing.on("error", reject);
    outgoing.end(body);
  });
}

type Writer = Pick<Database, "select" | "insert">;

export async function enqueueWebhook(tx: Writer, owner: string, event: typeof webhookEvents[number], payload: Record<string, unknown>) {
  const endpoints = await tx.select({ id: webhookEndpoints.id, events: webhookEndpoints.events }).from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.userId, owner), eq(webhookEndpoints.enabled, true)));
  const rows = endpoints.filter((row) => row.events.includes(event)).map((row) => ({ endpointId: row.id, event, payload }));
  if (rows.length) await tx.insert(webhookDeliveries).values(rows);
}

export async function runWebhooks(db: Database, send = deliver) {
  const now = new Date();
  const due = and(
    inArray(webhookDeliveries.status, ["queued", "processing"]),
    lte(webhookDeliveries.availableAt, now),
  );
  const rows = await db.select({ id: webhookDeliveries.id }).from(webhookDeliveries).where(due)
    .orderBy(asc(webhookDeliveries.availableAt)).limit(8);
  await Promise.all(rows.map(async ({ id }) => {
    const claim = randomUUID();
    const [delivery] = await db.update(webhookDeliveries).set({
      status: "processing", claim, availableAt: new Date(Date.now() + 60_000),
    }).where(and(eq(webhookDeliveries.id, id), due)).returning();
    if (!delivery) return;
    const [endpoint] = await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, delivery.endpointId));
    if (!endpoint) return;
    const start = Date.now();
    let httpStatus: number | null = null;
    let error: string | null = null;
    try {
      if (!endpoint.enabled) throw new Error("disabled");
      httpStatus = await send(endpoint, delivery);
      if (httpStatus < 200 || httpStatus >= 300) error = "http_error";
    } catch (cause) {
      error = !endpoint.enabled ? "endpoint_disabled" : cause instanceof ApiError ? cause.code : "delivery_unavailable";
    }
    const number = delivery.attemptCount + 1;
    const status = !error ? "succeeded" : endpoint.enabled && number < 5 ? "queued" : "failed";
    await db.transaction(async (tx) => {
      const [saved] = await tx.update(webhookDeliveries).set({
        status, claim: null, availableAt: new Date(Date.now() + Math.min(86400_000, 60_000 * 3 ** number)), attemptCount: number,
      }).where(and(eq(webhookDeliveries.id, id), eq(webhookDeliveries.claim, claim))).returning();
      if (saved) await tx.insert(webhookAttempts).values({ deliveryId: id, number, httpStatus, error, durationMs: Date.now() - start });
    });
  }));
  return rows.length;
}
