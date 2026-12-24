import { getSettings } from "@/modules/platform/settings";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { getDb } from "@/db/client";
import { canAdminister, listAuditEvents, listTickets } from "@/modules/tickets/service";
import { TicketList } from "@/components/tickets";

const auditLabels: Record<string, string> = {
  "ticket.created": "Ticket opened",
  "ticket.replied": "Reply sent",
  "ticket.in_progress": "Ticket marked in progress",
  "ticket.waiting_on_user": "Ticket marked waiting on user",
  "ticket.resolved": "Ticket resolved",
  "ticket.closed": "Ticket closed",
  "ticket.open": "Ticket reopened",
  "user.admin_granted": "Admin access granted",
};

const eventTime = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export default async function Admin() {
  const { user } = await requireSession();
  if (!canAdminister(user)) notFound();
  const db = getDb();
  const enabled = Boolean(user.demoWorkspace) || (await getSettings(db)).flags.tickets;
  const [tickets, audit] = await Promise.all([enabled ? listTickets(db, user, true) : [], listAuditEvents(db, user)]);
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Admin</h1><p className="hint mt-2">Respond to support requests and review recent changes.</p></div>
        {!user.demoWorkspace && <Button asChild><Link href="/admin/manage">Manage app</Link></Button>}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        {enabled && <TicketList rows={tickets} admin />}
        <section className="panel">
          <h2 className="border-b border-line px-5 py-4 text-lg font-semibold tracking-tight">Recent audit events</h2>
          {audit.length ? <ul className="divide-y divide-line">
            {audit.map((event) => <li key={event.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
              <span>{auditLabels[event.action] ?? event.action}</span>
              <time className="hint tabular-nums" dateTime={event.createdAt.toISOString()}>{eventTime.format(event.createdAt)} UTC</time>
            </li>)}
          </ul> : <p className="hint p-5">Ticket and admin changes will appear here.</p>}
        </section>
      </div>
    </>
  );
}
