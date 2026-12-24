import Link from "next/link";
import { requireSession } from "@/auth/session";
import { AccountTools, Tokens } from "@/components/platform/account-tools";
import { AccountSettings } from "@/components/account-settings";
import { Button } from "@/components/ui/button";

export default async function Settings() {
  const { user, session } = await requireSession();
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Account settings</h1><p className="hint mt-2">Manage your profile and sign-in security.</p></div>
      </div>
      {user.demoWorkspace || session.impersonatedBy ? (
        <section className="panel max-w-lg p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight">Demo profile</h2>
          <dl className="mt-4 border-y border-line py-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="hint">Name</dt><dd className="font-medium">{user.name}</dd></div>
          </dl>
          <p className="hint mt-4">Profile and security changes are available with a personal account.</p>
          {process.env.VIBEKIT_DEMO_MODE !== "true" && (
            <Button asChild variant="outline" className="mt-4"><Link href="/register">Create an account</Link></Button>
          )}
        </section>
      ) : (
        <>
        <AccountSettings name={user.name} email={user.email} enabled={Boolean(user.twoFactorEnabled)}
          requiredMfa={user.role === "admin"} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />
        <AccountTools />
        <div className="mt-5 max-w-3xl"><Tokens /></div>
        </>
      )}
    </>
  );
}
