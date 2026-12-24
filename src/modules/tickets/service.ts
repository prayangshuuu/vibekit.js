import { createHash } from "node:crypto";
import { and, asc, count, desc, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { auditEvents, notifications, ticketMessages, tickets, ticketStatus } from "@/db/schema";

import { enqueueWebhook } from "@/modules/platform/webhooks";

export const newTicket = z.strictObject({
  subject: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(10000),
});
export const newReply = z.strictObject({ body: newTicket.shape.body });
export const newStatus = z.strictObject({ status: z.enum(ticketStatus.enumValues) });
export const ticketId = z.uuid();

export type Actor = { id: string; role: string; twoFactorEnabled?: boolean | null; demoWorkspace?: string | null };

export function canAdminister(actor: Actor) {
  return actor.role === "admin" && Boolean(actor.twoFactorEnabled || actor.demoWorkspace);
}

export class TicketError extends Error {
  constructor(readonly status: 403 | 404 | 409, message: string) {
    super(message);
  }
}

export function requireAdmin(actor: Actor) {
  if (!canAdminister(actor)) {
    throw new TicketError(403, "Admin access requires an administrator with two-factor authentication.");
  }
}

function scope(actor: Actor, admin: boolean) {
  if (!admin) return eq(tickets.ownerId, actor.id);
  requireAdmin(actor);
  return actor.demoWorkspace ? eq(tickets.demoWorkspace, actor.demoWorkspace) : isNull(tickets.demoWorkspace);
}

export function listTickets(db: Database, actor: Actor, admin = false, limit = 100) {
  return db.select().from(tickets).where(scope(actor, admin))
    .orderBy(desc(tickets.updatedAt), desc(tickets.id)).limit(limit);
}

export async function ticketCounts(db: Database, actor: Actor, admin = false) {
  const rows = await db.select({ status: tickets.status, total: count() }).from(tickets)
    .where(scope(actor, admin)).groupBy(tickets.status);
  const totals = { open: 0, in_progress: 0, waiting_on_user: 0, resolved: 0, closed: 0 };
  for (const { status, total } of rows) totals[status] = total;
  return totals;
}

export async function readTicket(db: Database, actor: Actor, id: string, admin = false) {
  const [ticket] = await db.select().from(tickets).where(and(eq(tickets.id, id), scope(actor, admin)));
  if (!ticket) throw new TicketError(404, "Ticket not found.");
  const messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticket.id))
    .orderBy(asc(ticketMessages.createdAt), asc(ticketMessages.id));
  return { ticket, messages };
}

export async function createTicket(
  db: Database, actor: Actor, input: z.infer<typeof newTicket>, requestKey?: string,
) {
  const requestFingerprint = requestKey
    ? createHash("sha256").update(JSON.stringify([input.subject, input.body])).digest("hex")
    : null;
  return db.transaction(async (tx) => {
    const [ticket] = await tx.insert(tickets)
      .values({ ownerId: actor.id, demoWorkspace: actor.demoWorkspace, subject: input.subject, requestKey, requestFingerprint })
      .onConflictDoNothing({ target: [tickets.ownerId, tickets.requestKey] }).returning();
    if (!ticket) {
      if (!requestKey) throw new Error("Ticket insert returned no row.");
      const [previous] = await tx.select().from(tickets)
        .where(and(eq(tickets.ownerId, actor.id), eq(tickets.requestKey, requestKey)));
      if (!previous || previous.requestFingerprint !== requestFingerprint) {
        throw new TicketError(409, "This request key was already used for a different ticket.");
      }
      return previous;
    }
    await tx.insert(ticketMessages).values({ ticketId: ticket.id, authorId: actor.id, body: input.body });
    await tx.insert(auditEvents).values({ actorId: actor.id, demoWorkspace: actor.demoWorkspace, action: "ticket.created", targetId: ticket.id });
    if (!actor.demoWorkspace) await enqueueWebhook(tx, ticket.ownerId, "ticket.created", { ticket_id: ticket.id });
    return ticket;
  });
}

export async function replyToTicket(db: Database, actor: Actor, id: string, body: string, admin = false) {
  const owner = scope(actor, admin);
  return db.transaction(async (tx) => {
    const [ticket] = await tx.update(tickets).set({ updatedAt: new Date() })
      .where(and(eq(tickets.id, id), owner, ne(tickets.status, "closed"))).returning();
    if (!ticket) {
      const [closed] = await tx.select({ id: tickets.id }).from(tickets).where(and(eq(tickets.id, id), owner));
      if (closed) throw new TicketError(409, "This ticket is closed.");
      throw new TicketError(404, "Ticket not found.");
    }
    const [reply] = await tx.insert(ticketMessages).values({ ticketId: id, authorId: actor.id, body }).returning();
    await tx.insert(auditEvents).values({ actorId: actor.id, demoWorkspace: actor.demoWorkspace, action: "ticket.replied", targetId: id });
    if (!actor.demoWorkspace) {
      await enqueueWebhook(tx, ticket.ownerId, "ticket.replied", { ticket_id: id, message_id: reply.id });
      if (ticket.ownerId !== actor.id) await tx.insert(notifications).values({
        userId: ticket.ownerId, type: "support.reply", title: "New support reply",
        message: ticket.subject, actionPath: `/tickets/${id}`,
      });
    }
    return reply;
  });
}

export async function changeTicketStatus(
  db: Database, actor: Actor, id: string, status: z.infer<typeof newStatus>["status"], admin = false,
) {
  if (!admin && status !== "closed") throw new TicketError(403, "Only an administrator can reopen or resolve a ticket.");
  const condition = and(eq(tickets.id, id), scope(actor, admin));
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(tickets).where(condition).for("update");
    if (!current) throw new TicketError(404, "Ticket not found.");
    if (current.status === status) return current;
    const [ticket] = await tx.update(tickets).set({ status, updatedAt: new Date() }).where(condition).returning();
    await tx.insert(auditEvents).values({ actorId: actor.id, demoWorkspace: actor.demoWorkspace, action: `ticket.${status}`, targetId: id });
    if (!actor.demoWorkspace) await enqueueWebhook(tx, ticket.ownerId,
      status === "closed" ? "ticket.closed" : "ticket.status_changed", { ticket_id: id, status });
    return ticket;
  });
}

export function listAuditEvents(db: Database, actor: Actor) {
  requireAdmin(actor);
  return db.select().from(auditEvents)
    .where(actor.demoWorkspace ? eq(auditEvents.demoWorkspace, actor.demoWorkspace) : isNull(auditEvents.demoWorkspace))
    .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id)).limit(100);
}
