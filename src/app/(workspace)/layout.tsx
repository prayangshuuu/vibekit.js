import Link from "next/link";
import { requireSession } from "@/auth/session";
import { Brand } from "@/components/brand";
import { SignOut } from "@/components/sign-out";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return (
    <>
      <header className="border-b border-emerald-950/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-8">
          <Brand href="/dashboard" />
          <nav aria-label="Workspace" className="order-last flex w-full flex-wrap items-center gap-x-5 gap-y-2 text-sm sm:order-0 sm:w-auto sm:flex-1">
            <Link href="/dashboard" className="text-link">Dashboard</Link>
            <Link href="/tickets" className="text-link">Support tickets</Link>
            <Link href="/settings" className="text-link">Account</Link>
            {user.role === "admin" && <Link href="/admin" className="text-link">Admin</Link>}
          </nav>
          <SignOut />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8">{children}</main>
    </>
  );
}
