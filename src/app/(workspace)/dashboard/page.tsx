import Link from "next/link";
import { ArrowRight, BookOpen, CircleHelp, Plus, ShieldCheck } from "lucide-react";
import { requireSession } from "@/auth/session";
import { PageHeading } from "@/components/page-heading";
import { TicketList } from "@/components/tickets";
import { TicketSummary } from "@/components/ticket-summary";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";
import { listTickets, ticketCounts } from "@/modules/tickets/service";

export default async function Dashboard() {
  const { user } = await requireSession();
  const db = getDb();
  const enabled = Boolean(user.demoWorkspace) || (await getSettings(db)).flags.tickets;
  const [tickets, counts] = enabled
    ? await Promise.all([listTickets(db, user, false, 5), ticketCounts(db, user)])
    : [[], null];
  return <>
    <PageHeading title="Dashboard" description={`Welcome, ${user.name}.`} actions={enabled && (
      <Button asChild><Link href="/tickets#new-ticket"><Plus aria-hidden="true" /> Open a support ticket</Link></Button>
    )} />
    <div className="grid gap-5">
      {counts && <TicketSummary counts={counts} />}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,0.43fr)]">
        {enabled && <TicketList rows={tickets} title="Recent tickets" action={<Link className="text-link text-sm" href="/tickets">View all</Link>} />}
        <section className="panel">
          <h2 className="panel-heading">Resources</h2>
          <div className="divide-y divide-line">
            <Link href="/knowledge" className="resource-link">
              <BookOpen size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Knowledge base</span><span className="hint mt-0.5 block">Browse support articles.</span></span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </Link>
            <Link href="/faq" className="resource-link">
              <CircleHelp size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">FAQ</span><span className="hint mt-0.5 block">Answers to common questions.</span></span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </Link>
            {!user.demoWorkspace && <Link href="/settings" className="resource-link">
              <ShieldCheck size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Account security</span><span className="hint mt-0.5 block">{user.twoFactorEnabled ? "Two-factor authentication is on." : "Set up two-factor authentication."}</span></span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </Link>}
          </div>
        </section>
      </div>
    </div>
  </>;
}
