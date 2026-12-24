import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { requireSession } from "@/auth/session";
import { Button } from "@/components/ui/button";
import { TicketList } from "@/components/tickets";
import { getDb } from "@/db/client";
import { listTickets } from "@/modules/tickets/service";

export default async function Dashboard() {
  const { user } = await requireSession();
  const tickets = await listTickets(getDb(), user, false, 5);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="hint mt-1.5">Welcome, {user.name}.</p>
        </div>
        <Button asChild><Link href="/tickets">Open a support ticket <ArrowRight aria-hidden="true" /></Link></Button>
      </div>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_1fr]">
        <TicketList rows={tickets} title="Recent tickets" />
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
