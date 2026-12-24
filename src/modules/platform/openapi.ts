import { OpenAPIRegistry, OpenApiGeneratorV31, extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { newReply, newStatus, newTicket } from "@/modules/tickets/service";
import { credentialInput } from "@/auth/security";
import { tokenInput } from "./tokens";
import { webhookInput } from "./webhooks";
import { promptInput, runInput } from "./ai";
import { settingsSchema } from "./settings";

extendZodWithOpenApi(z);
const registry = new OpenAPIRegistry();
registry.registerComponent("securitySchemes", "session", { type: "apiKey", in: "cookie", name: "better-auth.session_token", description: "The hosted session cookie may use a Secure prefix." });
registry.registerComponent("securitySchemes", "token", { type: "http", scheme: "bearer", bearerFormat: "Scoped opaque vibekit token" });

type Method = "get" | "post" | "patch" | "delete";
type Access = "public" | "session" | "token";
type Endpoint = [Method, string, string, Access, z.ZodType?, number?, boolean?];
const endpoints: Endpoint[] = [
  ["get", "/branding", "Read public branding and module availability", "public"],
  ["get", "/faq", "List published FAQ articles", "public"],
  ["get", "/faq/categories", "List FAQ categories", "public"],
  ["get", "/faq/{slug}", "Read a published FAQ", "public"],
  ["get", "/knowledge", "List published knowledge articles", "public"],
  ["get", "/knowledge/categories", "List knowledge categories", "public"],
  ["get", "/knowledge/{slug}", "Read a published knowledge article", "public"],
  ["get", "/me", "Read your profile", "token"],
  ["get", "/me/sessions", "List active sessions", "session"],
  ["delete", "/me/sessions/{id}", "Revoke an active session", "session", undefined, 204],
  ["get", "/me/tokens", "List scoped tokens", "session"],
  ["post", "/me/tokens", "Create a scoped token", "session", tokenInput, 201],
  ["delete", "/me/tokens/{id}", "Revoke a scoped token", "session", undefined, 204],
  ["get", "/me/exports", "List your data exports", "session"],
  ["post", "/me/exports", "Create a personal data export", "session", undefined, 201, true],
  ["get", "/me/exports/{id}/download", "Download your personal data export", "session"],
  ["post", "/auth/sudo", "Re-authenticate the current session", "session", credentialInput],
  ["post", "/auth/mfa", "Complete MFA for a passwordless sign-in", "session", credentialInput],
  ["get", "/tickets", "List your support tickets", "token"],
  ["post", "/tickets", "Create a support ticket", "token", newTicket, 201],
  ["get", "/tickets/{id}", "Read your support ticket", "token"],
  ["get", "/tickets/{id}/messages", "Read a support conversation", "token"],
  ["post", "/tickets/{id}/messages", "Reply to a support ticket", "token", newReply, 201],
  ["post", "/tickets/{id}/close", "Close your support ticket", "token"],
  ["get", "/webhooks", "List your webhook endpoints", "token"],
  ["post", "/webhooks", "Create a webhook endpoint", "session", webhookInput, 201],
  ["patch", "/webhooks/{id}", "Edit a webhook endpoint", "session", webhookInput.partial()],
  ["delete", "/webhooks/{id}", "Remove a webhook endpoint", "session", undefined, 204],
  ["post", "/webhooks/{id}/rotate-secret", "Rotate the webhook secret", "session"],
  ["get", "/webhooks/{id}/deliveries", "List webhook deliveries", "token"],
  ["get", "/webhooks/{id}/deliveries/{delivery}", "Read a webhook delivery and its attempts", "token"],
  ["post", "/webhooks/{id}/deliveries/{delivery}/retry", "Queue a failed delivery for retry", "session", undefined, 202],
  ["get", "/notifications", "Read notifications", "session"],
  ["post", "/notifications/read-all", "Mark notifications read", "session", undefined, 204],
  ["patch", "/notifications/{id}", "Mark a notification read", "session", z.object({ read: z.literal(true) }), 204],
  ["get", "/referrals/me", "Read referral activity and rewards", "session"],
  ["get", "/ai/prompts", "List published Gemini prompts", "token"],
  ["get", "/ai/runs", "List your AI runs", "token"],
  ["post", "/ai/runs", "Run a published Gemini prompt", "token", runInput, 201, true],
  ["get", "/ai/runs/{id}", "Read an AI run", "token"],
  ["get", "/admin/tickets", "Read the support queue", "session"],
  ["get", "/admin/tickets/{id}", "Read a queue ticket", "session"],
  ["patch", "/admin/tickets/{id}", "Update the ticket state", "session", newStatus],
  ["get", "/admin/tickets/{id}/messages", "Read ticket messages as an administrator", "session"],
  ["post", "/admin/tickets/{id}/messages", "Reply as an administrator", "session", newReply, 201],
  ["get", "/admin/audit-events", "Read audit events", "session"],
  ["get", "/admin/settings", "Read application settings", "session"],
  ["patch", "/admin/settings", "Save runtime and branding settings", "session", settingsSchema],
  ["get", "/admin/content", "List draft and published articles", "session"],
  ["post", "/admin/content", "Create an article", "session", undefined, 201],
  ["patch", "/admin/content/{id}", "Edit an article", "session"],
  ["get", "/admin/prompts", "List Gemini prompt versions", "session"],
  ["post", "/admin/prompts", "Save a prompt version", "session", promptInput, 201],
  ["get", "/admin/referrals", "List referral conversions", "session"],
  ["post", "/admin/referrals/{id}/review", "Approve, reject or reward a referral", "session", undefined, 204],
  ["get", "/admin/users", "List user accounts", "session"],
  ["post", "/admin/users/{id}/actions", "Perform an account administration action", "session", undefined, 204],
];

for (const [method, path, summary, access, schema, status = 200, idempotent] of endpoints) {
  const params = Object.fromEntries([...path.matchAll(/\{([^}]+)\}/g)].map((match) => [match[1], z.string()]));
  registry.registerPath({
    method, path, summary,
    security: access === "public" ? [] : access === "token" ? [{ session: [] }, { token: [] }] : [{ session: [] }],
    request: {
      ...(Object.keys(params).length ? { params: z.object(params) } : {}),
      ...(schema ? { body: { required: true, content: { "application/json": { schema } } } } : {}),
      ...(idempotent ? { headers: z.object({ "Idempotency-Key": z.uuid() }) } : {}),
    },
    responses: {
      [status]: { description: "Success", ...(status === 204 ? {} : { content: { "application/json": { schema: z.object({ data: z.unknown() }).or(z.record(z.string(), z.unknown())) } } }) },
      ...(path === "/ai/runs" && method === "post" ? { 202: { description: "The run is still processing." } } : {}),
      default: { description: "API error", content: { "application/json": { schema: z.object({
        error: z.object({ code: z.string(), message: z.string(), request_id: z.uuid(), details: z.record(z.string(), z.unknown()) }),
      }) } } },
    },
  });
}

export const openApi = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0", info: { title: "vibekit.js REST API", version: "1.0.0" }, servers: [{ url: "/api/v1" }],
});
