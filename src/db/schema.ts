import { bigint, boolean, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const role = pgEnum("user_role", ["user", "admin"]);
export const ticketStatus = pgEnum("ticket_status", ["open", "in_progress", "waiting_on_user", "resolved", "closed"]);
export const ticketPriority = pgEnum("ticket_priority", ["low", "normal", "high", "urgent"]);

const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updated = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

export const demoWorkspaces = pgTable("demo_workspaces", {
  id: uuid().defaultRandom().primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [index("demo_workspaces_expiry_idx").on(table.expiresAt)]);

export const user = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text(),
  role: role().default("user").notNull(),
  demoWorkspace: uuid("demo_workspace").references(() => demoWorkspaces.id, { onDelete: "cascade" }),
  banned: boolean().default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
  createdAt: created(),
  updatedAt: updated(),
}, (table) => [uniqueIndex("demo_workspace_role_idx").on(table.demoWorkspace, table.role)]);

export const session = pgTable("sessions", {
  id: text().primaryKey(),
  token: text().notNull().unique(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  impersonatedBy: text("impersonated_by"),
  needsMfa: boolean("needs_mfa").default(false).notNull(),
  sudoUntil: timestamp("sudo_until", { withTimezone: true }),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: created(),
  updatedAt: updated(),
}, (table) => [index("sessions_user_idx").on(table.userId)]);

export const account = pgTable("accounts", {
  id: text().primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text(),
  password: text(),
  createdAt: created(),
  updatedAt: updated(),
}, (table) => [index("accounts_user_idx").on(table.userId)]);

export const verification = pgTable("verifications", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: created(),
  updatedAt: updated(),
}, (table) => [index("verifications_identifier_idx").on(table.identifier)]);

export const twoFactor = pgTable("two_factors", {
  id: text().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }).unique(),
  secret: text().notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean().default(true),
  failedVerificationCount: integer("failed_verification_count"),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

export const rateLimit = pgTable("rate_limits", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const tickets = pgTable("tickets", {
  id: uuid().defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  subject: text().notNull(),
  demoWorkspace: uuid("demo_workspace").references(() => demoWorkspaces.id, { onDelete: "cascade" }),
  requestKey: uuid("request_key"),
  requestFingerprint: text("request_fingerprint"),
  status: ticketStatus().default("open").notNull(),
  priority: ticketPriority().default("normal").notNull(),
  createdAt: created(),
  updatedAt: updated(),
}, (table) => [
  index("tickets_workspace_updated_idx").on(table.demoWorkspace, table.updatedAt),
  index("tickets_owner_updated_idx").on(table.ownerId, table.updatedAt),
  uniqueIndex("tickets_owner_request_idx").on(table.ownerId, table.requestKey),
]);

export const ticketMessages = pgTable("ticket_messages", {
  id: uuid().defaultRandom().primaryKey(),
  ticketId: uuid("ticket_id").notNull().references(() => tickets.id, { onDelete: "cascade" }),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  body: text().notNull(),
  createdAt: created(),
}, (table) => [index("ticket_messages_ticket_created_idx").on(table.ticketId, table.createdAt)]);

export const auditEvents = pgTable("audit_events", {
  id: uuid().defaultRandom().primaryKey(),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  action: text().notNull(),
  demoWorkspace: uuid("demo_workspace").references(() => demoWorkspaces.id, { onDelete: "cascade" }),
  targetId: text("target_id"),
  createdAt: created(),
}, (table) => [index("audit_created_idx").on(table.createdAt), index("audit_workspace_created_idx").on(table.demoWorkspace, table.createdAt)]);

export const passkey = pgTable("passkeys", {
  id: text().primaryKey(),
  name: text(),
  publicKey: text("public_key").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  credentialID: text("credential_id").notNull().unique(),
  counter: integer().notNull(),
  deviceType: text("device_type").notNull(),
  backedUp: boolean("backed_up").notNull(),
  transports: text(),
  createdAt: timestamp("created_at", { withTimezone: true }),
  aaguid: text(),
}, (table) => [index("passkeys_user_idx").on(table.userId)]);

export const appSettings = pgTable("app_settings", {
  key: text().primaryKey(),
  value: jsonb().$type<unknown>().notNull(),
  updatedAt: updated(),
});

export const articles = pgTable("articles", {
  id: uuid().defaultRandom().primaryKey(),
  kind: text({ enum: ["faq", "knowledge"] }).notNull(),
  slug: text().notNull().unique(),
  category: text().notNull(),
  title: text().notNull(),
  body: text().notNull(),
  published: boolean().default(false).notNull(),
  updatedAt: updated(),
});

export const notifications = pgTable("notifications", {
  id: uuid().defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  type: text().notNull(),
  title: text().notNull(),
  message: text().notNull(),
  actionPath: text("action_path"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: created(),
}, (table) => [index("notifications_user_created_idx").on(table.userId, table.createdAt)]);

export const apiTokens = pgTable("api_tokens", {
  id: uuid().defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text().notNull(),
  digest: text().notNull().unique(),
  abilities: jsonb().$type<string[]>().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: created(),
}, (table) => [index("api_tokens_user_idx").on(table.userId)]);

export const webhookEndpoints = pgTable("webhook_endpoints", {
  id: uuid().defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  url: text().notNull(),
  signingSecret: text("signing_secret").notNull(),
  events: jsonb().$type<string[]>().notNull(),
  enabled: boolean().default(true).notNull(),
  createdAt: created(),
}, (table) => [index("webhook_endpoints_user_idx").on(table.userId)]);

export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: uuid().defaultRandom().primaryKey(),
  endpointId: uuid("endpoint_id").notNull().references(() => webhookEndpoints.id, { onDelete: "cascade" }),
  event: text().notNull(),
  payload: jsonb().$type<Record<string, unknown>>().notNull(),
  status: text({ enum: ["queued", "processing", "succeeded", "failed"] }).default("queued").notNull(),
  attemptCount: integer("attempt_count").default(0).notNull(),
  availableAt: timestamp("available_at", { withTimezone: true }).defaultNow().notNull(),
  claim: uuid(),
  createdAt: created(),
}, (table) => [index("webhook_deliveries_due_idx").on(table.status, table.availableAt), index("webhook_deliveries_endpoint_idx").on(table.endpointId)]);

export const webhookAttempts = pgTable("webhook_attempts", {
  id: uuid().defaultRandom().primaryKey(),
  deliveryId: uuid("delivery_id").notNull().references(() => webhookDeliveries.id, { onDelete: "cascade" }),
  number: integer().notNull(),
  httpStatus: integer("http_status"),
  error: text(),
  durationMs: integer("duration_ms").notNull(),
  createdAt: created(),
}, (table) => [uniqueIndex("webhook_attempt_number_idx").on(table.deliveryId, table.number)]);

export const referralCodes = pgTable("referral_codes", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  code: text().notNull().unique(),
  clicks: integer().default(0).notNull(),
});

export const referralConversions = pgTable("referral_conversions", {
  id: uuid().defaultRandom().primaryKey(),
  referrerId: text("referrer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  referredId: text("referred_id").notNull().references(() => user.id, { onDelete: "cascade" }).unique(),
  status: text({ enum: ["pending", "qualified", "rejected", "rewarded"] }).default("pending").notNull(),
  reward: integer().default(0).notNull(),
  createdAt: created(),
}, (table) => [index("referral_conversions_referrer_idx").on(table.referrerId)]);

export const aiPrompts = pgTable("ai_prompts", {
  id: uuid().defaultRandom().primaryKey(),
  key: text().notNull(),
  version: integer().notNull(),
  title: text().notNull(),
  template: text().notNull(),
  model: text().notNull(),
  published: boolean().default(false).notNull(),
  createdAt: created(),
}, (table) => [uniqueIndex("ai_prompt_version_idx").on(table.key, table.version)]);

export const aiBudgets = pgTable("ai_budgets", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  day: text().notNull(),
  reserved: integer().default(0).notNull(),
  used: integer().default(0).notNull(),
}, (table) => [uniqueIndex("ai_budget_user_day_idx").on(table.userId, table.day)]);

export const aiRuns = pgTable("ai_runs", {
  id: uuid().defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  promptId: uuid("prompt_id").notNull().references(() => aiPrompts.id, { onDelete: "restrict" }),
  requestKey: uuid("request_key").notNull(),
  fingerprint: text().notNull(),
  input: text().notNull(),
  status: text({ enum: ["running", "succeeded", "failed"] }).notNull(),
  result: text(),
  errorCode: text("error_code"),
  reservedTokens: integer("reserved_tokens").default(0).notNull(),
  inputTokens: integer("input_tokens").default(0).notNull(),
  outputTokens: integer("output_tokens").default(0).notNull(),
  cacheHit: boolean("cache_hit").default(false).notNull(),
  createdAt: created(),
}, (table) => [
  uniqueIndex("ai_run_idempotency_idx").on(table.userId, table.requestKey),
  index("ai_runs_cache_idx").on(table.userId, table.promptId, table.fingerprint, table.status),
]);

export const userExports = pgTable("user_exports", {
  id: uuid().defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  requestKey: uuid("request_key").notNull(),
  data: jsonb().$type<Record<string, unknown>>().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: created(),
}, (table) => [uniqueIndex("exports_user_request_idx").on(table.userId, table.requestKey)]);
