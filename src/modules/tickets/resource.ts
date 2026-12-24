import type { ticketMessages, tickets } from "@/db/schema";

export function ticketResource(row: typeof tickets.$inferSelect) {
  return {
    id: row.id, subject: row.subject, status: row.status, priority: row.priority,
    created_at: row.createdAt.toISOString(), updated_at: row.updatedAt.toISOString(),
  };
}

export function messageResource(row: typeof ticketMessages.$inferSelect) {
  return { id: row.id, ticket_id: row.ticketId, body: row.body, created_at: row.createdAt.toISOString() };
}
