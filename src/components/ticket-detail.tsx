import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { getDb } from "@/db/client";
import { readTicket, TicketError, ticketId } from "@/modules/tickets/service";
import { TicketForm } from "./ticket-form";
import { TicketStatus } from "./tickets";

const time = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export async function TicketDetail({ id, admin = false }: { id: string; admin?: boolean }) {
  if (!ticketId.safeParse(id).success) notFound();
  const { user } = await requireSession();
  const { ticket, messages } = await readTicket(getDb(), user, id, admin).catch((error: unknown) => {
    if (error instanceof TicketError) notFound();
    throw error;
  });
  return (
    <div className="max-w-3xl">
      <Link className="text-link text-sm" href={admin ? "/admin" : "/tickets"}>← {admin ? "Support queue" : "Support tickets"}</Link>
      <div className="mt-4 flex flex-wrap items-start gap-3">
        <h1 className="page-title min-w-0 flex-1 break-words">{ticket.subject}</h1>
        <TicketStatus status={ticket.status} />
      </div>
      <section className="panel mt-6 divide-y divide-emerald-950/10" aria-label="Conversation">
        {messages.map((message) => (
          <article key={message.id} className="p-5">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <p className="font-semibold">{message.authorId === user.id ? "You" : message.authorId === ticket.ownerId ? "Requester" : "Support team"}</p>
              <time className="hint" dateTime={message.createdAt.toISOString()}>{time.format(message.createdAt)} UTC</time>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words">{message.body}</p>
          </article>
        ))}
      </section>
      <div className="panel mt-5 grid gap-5 p-5">
        {ticket.status !== "closed" && <TicketForm mode="reply" id={id} admin={admin} />}
        {admin ? <TicketForm mode="status" id={id} currentStatus={ticket.status} />
          : ticket.status !== "closed" ? <TicketForm mode="close" id={id} /> : <p className="hint">This ticket is closed.</p>}
      </div>
    </div>
  );
}
