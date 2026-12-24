import { createHash, timingSafeEqual } from "node:crypto";
import { getDb } from "@/db/client";
import { runWebhooks } from "@/modules/platform/webhooks";

export const maxDuration = 20;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json({ processed: await runWebhooks(getDb()) });
}
