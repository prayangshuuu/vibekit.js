import { notFound } from "next/navigation";
import { getSettings } from "@/modules/platform/settings";
import { requireSession } from "@/auth/session";
import { TicketForm } from "@/components/ticket-form";
import { TicketList } from "@/components/tickets";
import { getDb } from "@/db/client";
import { listTickets } from "@/modules/tickets/service";

export default async function Tickets() {
  const { user } = await requireSession();
  if (!user.demoWorkspace && !(await getSettings(getDb())).flags.tickets) notFound();
  const rows = await listTickets(getDb(), user);
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Support tickets</h1><p className="hint mt-2">Get help or follow up on an existing request.</p></div>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section id="new-ticket" aria-labelledby="new-ticket-title" className="panel scroll-mt-5 p-5 sm:p-6">
          <h2 id="new-ticket-title" className="mb-4 text-lg font-semibold tracking-tight">New ticket</h2>
          <TicketForm mode="create" />
        </section>
        <TicketList rows={rows} />
      </div>
    </>
  );
}
