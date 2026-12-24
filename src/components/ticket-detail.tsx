import { getSettings } from "@/modules/platform/settings";
import { ChevronLeft, MessagesSquare } from "lucide-react";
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
  if (!user.demoWorkspace && !(await getSettings(getDb())).flags.tickets) notFound();
  const { ticket, messages } = await readTicket(getDb(), user, id, admin).catch((error: unknown) => {
    if (error instanceof TicketError) notFound();
    throw error;
  });
  return (
    <div className="max-w-4xl">
      <Link className="text-link inline-flex min-h-9 items-center gap-1.5 text-sm" href={admin ? "/admin" : "/tickets"}>
        <ChevronLeft size={16} aria-hidden="true" />{admin ? "Support queue" : "Support tickets"}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="page-title min-w-0 flex-1 wrap-anywhere">{ticket.subject}</h1>
        <TicketStatus status={ticket.status} />
      </div>
      <section className="panel mt-6 divide-y divide-line" aria-labelledby="conversation">
        <h2 id="conversation" className="flex items-center gap-2 px-4 py-3.5 text-base font-semibold tracking-tight sm:px-5">
          <MessagesSquare size={17} className="text-primary" aria-hidden="true" />Conversation
        </h2>
        {messages.map((message) => (
          <article key={message.id} className={message.authorId === ticket.ownerId ? "p-5 sm:p-6" : "bg-accent/55 p-5 last:rounded-b-xl sm:p-6"}>
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <p className="font-semibold">{message.authorId === user.id ? "You" : message.authorId === ticket.ownerId ? "Requester" : "Support team"}</p>
              <time className="hint" dateTime={message.createdAt.toISOString()}>{time.format(message.createdAt)} UTC</time>
            </div>
            <p className="mt-2 max-w-[70ch] leading-relaxed wrap-anywhere whitespace-pre-wrap">{message.body}</p>
          </article>
        ))}
      </section>
      <div className="panel mt-5 grid gap-5 p-5 sm:p-6">
        {ticket.status !== "closed" && <TicketForm mode="reply" id={id} admin={admin} />}
        <div className={ticket.status !== "closed" ? "border-t border-line pt-5" : undefined}>
          {admin ? <TicketForm mode="status" id={id} currentStatus={ticket.status} />
            : ticket.status !== "closed" ? <TicketForm mode="close" id={id} /> : <p className="hint">This ticket is closed.</p>}
        </div>
      </div>
    </div>
  );
}
