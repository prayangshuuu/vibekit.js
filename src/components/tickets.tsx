import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Inbox } from "lucide-react";
import type { tickets } from "@/db/schema";
import { cn } from "@/lib/utils";

export const statusLabels = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_user: "Waiting on user",
  resolved: "Resolved",
  closed: "Closed",
};

const statusStyles = {
  open: "bg-[var(--color-status-open-bg)] text-[var(--color-status-open-fg)]",
  in_progress: "bg-[var(--color-status-progress-bg)] text-[var(--color-status-progress-fg)]",
  waiting_on_user: "bg-[var(--color-status-waiting-bg)] text-[var(--color-status-waiting-fg)]",
  resolved: "bg-[var(--color-status-resolved-bg)] text-[var(--color-status-resolved-fg)]",
  closed: "bg-[var(--color-status-closed-bg)] text-[var(--color-status-closed-fg)]",
};

const updatedDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function TicketStatus({ status }: { status: keyof typeof statusLabels }) {
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider whitespace-nowrap", statusStyles[status])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{statusLabels[status]}
    </span>
  );
}

export function TicketList({ rows, admin = false, title = admin ? "Support queue" : "Your tickets", action }: { rows: (typeof tickets.$inferSelect)[]; admin?: boolean; title?: string; action?: ReactNode }) {
  return (
    <section className="panel min-w-0">
      <div className="panel-heading flex flex-wrap items-center justify-between gap-2"><h2>{title}</h2>{action}</div>
      {rows.length ? <ul className="divide-y divide-line">
        {rows.map((ticket) => (
          <li key={ticket.id}>
            <Link href={`${admin ? "/admin" : ""}/tickets/${ticket.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 hover:bg-accent/55 focus-visible:outline-offset-[-3px] sm:px-5 sm:grid-cols-[minmax(0,1fr)_auto_1rem]">
              <span className="col-span-2 min-w-0 sm:col-span-1">
                <span className="block font-medium wrap-anywhere">{ticket.subject}</span>
                <time className="hint mt-0.5 block tabular-nums" dateTime={ticket.updatedAt.toISOString()}>Updated {updatedDate.format(ticket.updatedAt)}</time>
              </span>
              <TicketStatus status={ticket.status} />
              <ArrowUpRight className="justify-self-end text-muted-foreground group-hover:text-primary" size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul> : <div className="px-5 py-8">
        <span className="mb-3 grid size-10 place-items-center rounded-xl bg-accent text-primary" aria-hidden="true"><Inbox size={20} /></span>
        <p className="font-medium">No support tickets yet</p>
        <p className="hint mt-1">{admin ? "New support requests will appear here." : "Open a ticket to start a conversation with support."}</p>
      </div>}
      {rows.length === 100 && <p className="hint border-t border-line px-5 py-3">Showing the 100 most recently updated tickets.</p>}
    </section>
  );
}
