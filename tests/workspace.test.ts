import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAuth } from "@/auth/server";
import { createLocalDatabase } from "@/db/client";
import { auditEvents } from "@/db/schema";
import { changeTicketStatus, createTicket, listAuditEvents, listTickets, readTicket, replyToTicket, TicketError } from "@/modules/tickets/service";
import { cookieHeader, createTestAdmin, password, totp } from "./fixtures";

const db = createLocalDatabase();
const baseURL = "http://localhost:3000";
const auth = createAuth(db, { baseURL, secret: "integration-test-secret-used-only-in-isolation", email: false });
const email = "admin@example.test";

beforeAll(async () => migrate(db, { migrationsFolder: "./drizzle" }));
afterAll(async () => db.$client.close());

describe("workspace", () => {
  it("keeps demo users, tickets, and audit events out of regular admin access", async () => {
    const demoAuth = createAuth(db, { baseURL, secret: "isolated-demo-integration-test-auth-secret", email: false, quickDemo: true });
    const headers = new Headers({ origin: baseURL, "content-type": "application/json" });
    const response = await demoAuth.handler(new Request(`${baseURL}/api/auth/sign-in/demo`, {
      method: "POST", headers, body: JSON.stringify({ role: "admin" }),
    }));
    expect(response.status).toBe(200);
    headers.set("cookie", cookieHeader(response));
    const demo = await demoAuth.api.getSession({ headers });
    expect(demo?.user).toMatchObject({ role: "admin", twoFactorEnabled: false });
    if (!demo?.user.demoWorkspace) throw new Error("Demo login did not create a workspace.");

    const regularAdmin = { id: "regular-admin-scope", role: "admin", twoFactorEnabled: true };
    const [sample] = await listTickets(db, demo.user, true);
    expect(sample.subject).toBe("Update my notification email");
    await expect(readTicket(db, regularAdmin, sample.id, true)).rejects.toMatchObject({ status: 404 });
    expect(await listAuditEvents(db, regularAdmin)).toEqual([]);
    expect(await listAuditEvents(db, demo.user)).toHaveLength(1);
    await expect(demoAuth.api.updateUser({ headers, body: { name: "Changed" } })).rejects.toMatchObject({ status: "FORBIDDEN" });
    const disabled = await auth.handler(new Request(`${baseURL}/api/auth/sign-in/demo`, {
      method: "POST", headers: { origin: baseURL, "content-type": "application/json" }, body: JSON.stringify({ role: "admin" }),
    }));
    expect(disabled.status).toBe(404);
  });

  it("keeps tickets private, records changes, and closes tickets idempotently", async () => {
    const { user: owner } = await auth.api.signUpEmail({ body: { name: "Owner", email: "owner@example.test", password } });
    const submitted = await auth.handler(new Request(`${baseURL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { origin: baseURL, "content-type": "application/json" },
      body: JSON.stringify({ name: "Other", email: "other@example.test", password, role: "admin" }),
    }));
    const rejected = await submitted.json();
    expect(submitted.status).toBe(400);
    expect(rejected).toHaveProperty("code");
    const { user: other } = await auth.api.signUpEmail({ body: { name: "Other", email: "other@example.test", password } });
    expect(other.role).toBe("user");
    const { admin, key } = await createTestAdmin(db, auth, email);

    const challenge = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
    expect(await challenge.clone().json()).toMatchObject({ twoFactorRedirect: true });
    const challengeHeaders = new Headers({ cookie: cookieHeader(challenge) });
    expect(await auth.api.getSession({ headers: challengeHeaders })).toBeNull();
    const verified = await auth.api.verifyTOTP({ headers: challengeHeaders, body: { code: await totp(key) }, asResponse: true });
    const headers = new Headers({ cookie: cookieHeader(verified) });
    expect(await auth.api.getSession({ headers })).toMatchObject({ user: { id: admin.id, role: "admin", twoFactorEnabled: true } });
    await expect(auth.api.disableTwoFactor({ headers, body: { password } })).rejects.toMatchObject({ status: "FORBIDDEN" });

    const input = { subject: "I need help", body: "Initial message" };
    const requestKey = crypto.randomUUID();
    const [ticket, replay] = await Promise.all([
      createTicket(db, owner, input, requestKey),
      createTicket(db, owner, input, requestKey),
    ]);
    expect(replay.id).toBe(ticket.id);
    await expect(createTicket(db, owner, { ...input, body: "Different message" }, requestKey)).rejects.toMatchObject({ status: 409 });
    expect(await listTickets(db, other)).toHaveLength(0);
    await expect(readTicket(db, other, ticket.id)).rejects.toMatchObject({ status: 404 });
    expect(() => listTickets(db, other, true)).toThrow(TicketError);
    await expect(replyToTicket(db, other, ticket.id, "No access")).rejects.toMatchObject({ status: 404 });

    await replyToTicket(db, admin, ticket.id, "Here to help", true);
    await changeTicketStatus(db, admin, ticket.id, "resolved", true);
    await Promise.all([
      changeTicketStatus(db, owner, ticket.id, "closed"),
      changeTicketStatus(db, owner, ticket.id, "closed"),
    ]);
    await expect(replyToTicket(db, owner, ticket.id, "Closed")).rejects.toMatchObject({ status: 409 });
    expect((await readTicket(db, owner, ticket.id)).messages.map((message) => message.body)).toEqual(["Initial message", "Here to help"]);
    expect((await db.select().from(auditEvents)).filter((row) => !row.demoWorkspace).map((row) => row.action).sort()).toEqual([
      "ticket.closed", "ticket.created", "ticket.replied", "ticket.resolved",
    ]);
  });
});
