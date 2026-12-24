import { requireSession } from "@/auth/session";
import { TicketForm } from "@/components/ticket-form";
import { TicketList } from "@/components/tickets";
import { getDb } from "@/db/client";
import { listTickets } from "@/modules/tickets/service";

export default async function Tickets() {
  const { user } = await requireSession();
  const rows = await listTickets(getDb(), user);
  return (
    <>
      <h1 className="page-title">Support tickets</h1>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_1.4fr]">
        <section className="panel p-5">
          <h2 className="mb-4 font-semibold">New ticket</h2>
          <TicketForm mode="create" />
        </section>
        <TicketList rows={rows} />
      </div>
    </>
  );
}
