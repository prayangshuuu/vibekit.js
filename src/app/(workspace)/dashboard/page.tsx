import Link from "next/link";
import { ArrowUpRight, LifeBuoy, Shield } from "lucide-react";
import { requireSession } from "@/auth/session";

export default async function Dashboard() {
  const { user } = await requireSession();
  return (
    <>
      <h1 className="page-title">Dashboard</h1>
      <p className="hint mt-2">Welcome, {user.name}.</p>
      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <Link href="/tickets" className="panel group p-6 hover:border-primary">
          <LifeBuoy className="text-primary" aria-hidden="true" />
          <h2 className="mt-4 flex items-center justify-between font-semibold">Support tickets <ArrowUpRight size={17} aria-hidden="true" /></h2>
          <p className="hint mt-2">Create a ticket or check replies from your support team.</p>
        </Link>
        <Link href="/settings" className="panel group p-6 hover:border-primary">
          <Shield className="text-primary" aria-hidden="true" />
          <h2 className="mt-4 flex items-center justify-between font-semibold">Account security <ArrowUpRight size={17} aria-hidden="true" /></h2>
          <p className="hint mt-2">{user.twoFactorEnabled ? "Two-factor authentication is on." : "Protect your account with two-factor authentication."}</p>
        </Link>
      </div>
    </>
  );
}
