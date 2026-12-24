import Link from "next/link";
import { ArrowUpRight, Inbox } from "lucide-react";
import type { tickets } from "@/db/schema";

export const statusLabels = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_user: "Waiting on user",
  resolved: "Resolved",
  closed: "Closed",
};

export function TicketStatus({ status }: { status: keyof typeof statusLabels }) {
  return <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium whitespace-nowrap text-accent-foreground">{statusLabels[status]}</span>;
}

export function TicketList({ rows, admin = false, title = admin ? "Support queue" : "Your tickets" }: { rows: (typeof tickets.$inferSelect)[]; admin?: boolean; title?: string }) {
  return (
    <section className="panel">
      <h2 className="border-b border-line px-5 py-4 font-semibold">{title}</h2>
      {rows.length ? <ul className="divide-y divide-line">
        {rows.map((ticket) => (
          <li key={ticket.id}>
            <Link href={`${admin ? "/admin" : ""}/tickets/${ticket.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-accent/50">
              <span className="min-w-0 flex-1 break-words font-medium">{ticket.subject}</span>
              <TicketStatus status={ticket.status} />
              <ArrowUpRight className="shrink-0 text-muted-foreground" size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul> : <div className="px-5 py-9 text-center"><Inbox className="mx-auto mb-2 text-primary" aria-hidden="true" /><p className="font-medium">No support tickets yet</p><p className="hint mt-1">{admin ? "New support requests will appear here." : "Open a ticket to start a conversation with support."}</p></div>}
      {rows.length === 100 && <p className="hint border-t border-line px-5 py-3">Showing the 100 most recently updated tickets.</p>}
    </section>
  );
}
