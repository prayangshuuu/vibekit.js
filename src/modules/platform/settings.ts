import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { appSettings, auditEvents } from "@/db/schema";

export const modules = ["tickets", "referrals", "ai", "registrations"] as const;
export const settingsSchema = z.strictObject({
  name: z.string().trim().min(1).max(64).default("vibekit.js"),
  tagline: z.string().trim().max(160).default(""),
  logo_url: z.union([z.literal(""), z.url({ protocol: /^https$/ })]).default(""),
  announcement: z.string().trim().max(400).default(""),
  flags: z.object({
    tickets: z.boolean().default(true), referrals: z.boolean().default(false),
    ai: z.boolean().default(false), registrations: z.boolean().default(true),
  }).default({ tickets: true, referrals: false, ai: false, registrations: true }),
  daily_tokens: z.number().int().min(1000).max(2_000_000).default(20000),
});

export async function getSettings(db: Database) {
  const [row] = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, "platform"));
  return settingsSchema.parse(row?.value ?? {});
}

export async function saveSettings(db: Database, actorId: string, input: unknown) {
  const value = settingsSchema.parse(input);
  await db.transaction(async (tx) => {
    await tx.insert(appSettings).values({ key: "platform", value })
      .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
    await tx.insert(auditEvents).values({ actorId, action: "settings.updated", targetId: "platform" });
  });
  return value;
}
