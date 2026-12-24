import { getSettings } from "@/modules/platform/settings";
import Link from "next/link";
import { Plus, ShieldCheck } from "lucide-react";
import { requireSession } from "@/auth/session";
import { Button } from "@/components/ui/button";
import { TicketList } from "@/components/tickets";
import { getDb } from "@/db/client";
import { listTickets } from "@/modules/tickets/service";

export default async function Dashboard() {
  const { user } = await requireSession();
  const db = getDb();
  const enabled = Boolean(user.demoWorkspace) || (await getSettings(db)).flags.tickets;
  const tickets = enabled ? await listTickets(db, user, false, 5) : [];
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="hint mt-1.5">Welcome, {user.name}.</p>
        </div>
        {enabled && <Button asChild><Link href="/tickets#new-ticket"><Plus aria-hidden="true" /> Open a support ticket</Link></Button>}
      </div>
      <div className={user.demoWorkspace ? "max-w-4xl" : "grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_1fr]"}>
        {enabled && <TicketList rows={tickets} title="Recent tickets" />}
        {!user.demoWorkspace && (
          <Link href="/settings" className="panel flex items-start gap-3.5 p-5 hover:border-primary">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Account security</h2>
              <p className="hint mt-1">{user.twoFactorEnabled ? "Two-factor authentication is on." : "Protect your account with two-factor authentication."}</p>
            </div>
          </Link>
        )}
      </div>
    </>
  );
}
