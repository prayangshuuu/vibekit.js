import { requireSession } from "@/auth/session";
import { getDb } from "@/db/client";
import { listAuditEvents, listTickets } from "@/modules/tickets/service";
import { TicketList } from "@/components/tickets";
import { notFound } from "next/navigation";

export default async function Admin() {
  const { user } = await requireSession();
  if (user.role !== "admin" || !user.twoFactorEnabled) notFound();
  const db = getDb();
  const [tickets, audit] = await Promise.all([listTickets(db, user, true), listAuditEvents(db, user)]);
  return (
    <>
      <h1 className="page-title">Admin</h1>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
        <TicketList rows={tickets} admin />
        <section className="panel">
          <h2 className="border-b border-emerald-950/10 px-5 py-4 font-semibold">Recent audit events</h2>
          {audit.length ? <ul className="divide-y divide-emerald-950/10">
            {audit.map((event) => <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <span>{event.action}</span>
              <time className="hint" dateTime={event.createdAt.toISOString()}>{event.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</time>
            </li>)}
          </ul> : <p className="hint p-5">No audit events yet.</p>}
        </section>
      </div>
    </>
  );
}
