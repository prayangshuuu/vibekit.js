import { bigint, boolean, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
  twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
  createdAt: created(),
  updatedAt: updated(),
}, (table) => [uniqueIndex("demo_workspace_role_idx").on(table.demoWorkspace, table.role)]);

export const session = pgTable("sessions", {
  id: text().primaryKey(),
  token: text().notNull().unique(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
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
