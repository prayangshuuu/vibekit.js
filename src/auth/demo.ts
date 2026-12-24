import { randomUUID } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { APIError, createAuthEndpoint, formCsrfMiddleware, getSessionFromCtx } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import type { BetterAuthPlugin } from "better-auth";
import { z } from "zod";
import type { Database } from "@/db/client";
import { auditEvents, demoWorkspaces, ticketMessages, tickets, user } from "@/db/schema";

const hour = 60 * 60 * 1000;
const roles = ["user", "admin"] as const;

async function startWorkspace(db: Database, role: typeof roles[number], existing?: string | null) {
  const now = new Date();
  if (existing) {
    const [participant] = await db.select({ user, expiresAt: demoWorkspaces.expiresAt })
      .from(user).innerJoin(demoWorkspaces, eq(user.demoWorkspace, demoWorkspaces.id))
      .where(and(eq(user.demoWorkspace, existing), eq(user.role, role), gt(demoWorkspaces.expiresAt, now)));
    if (participant) return participant;
  }

  return db.transaction(async (tx) => {
    await tx.delete(demoWorkspaces).where(lt(demoWorkspaces.expiresAt, now));
    const expiresAt = new Date(now.getTime() + 24 * hour);
    const [workspace] = await tx.insert(demoWorkspaces).values({ expiresAt }).returning();
    const [member, admin] = await tx.insert(user).values(roles.map((demoRole) => ({
      id: randomUUID(),
      email: `${demoRole}+${workspace.id}@demo.example.invalid`,
      name: demoRole === "user" ? "Demo User" : "Demo Admin",
      role: demoRole,
      demoWorkspace: workspace.id,
    }))).returning();
    const [ticket] = await tx.insert(tickets).values({
      ownerId: member.id,
      demoWorkspace: workspace.id,
      subject: "Update my notification email",
    }).returning();
    await tx.insert(ticketMessages).values({
      ticketId: ticket.id,
      authorId: member.id,
      body: "Hi, where can I see which email address is connected to my account?",
    });
    await tx.insert(auditEvents).values({
      actorId: member.id, action: "ticket.created", targetId: ticket.id, demoWorkspace: workspace.id,
    });
    return { user: role === "admin" ? admin : member, expiresAt };
  });
}

export function demoSignIn(db: Database) {
  return {
    id: "vibekit-demo",
    endpoints: {
      signInDemo: createAuthEndpoint("/sign-in/demo", {
        method: "POST",
        body: z.strictObject({ role: z.enum(roles) }),
        use: [formCsrfMiddleware],
      }, async (ctx) => {
        if (ctx.request?.headers.get("origin") !== new URL(ctx.context.baseURL).origin) {
          throw new APIError("FORBIDDEN", { message: "Open the demo from the app's sign-in page." });
        }
        const previous = await getSessionFromCtx(ctx, { disableRefresh: true });
        const existing = typeof previous?.user.demoWorkspace === "string" ? previous.user.demoWorkspace : null;
        const participant = await startWorkspace(db, ctx.body.role, existing);
        const expiresAt = new Date(Math.min(participant.expiresAt.getTime(), Date.now() + hour));
        const session = await ctx.context.internalAdapter.createSession(participant.user.id, true, { expiresAt }, true);
        if (!session) throw new APIError("INTERNAL_SERVER_ERROR", { message: "The demo could not start. Try again." });
        if (existing && previous) await ctx.context.internalAdapter.deleteSession(previous.session.token);
        await setSessionCookie(ctx, { user: participant.user, session }, true);
        return ctx.json({ role: ctx.body.role });
      }),
    },
  } satisfies BetterAuthPlugin;
}
