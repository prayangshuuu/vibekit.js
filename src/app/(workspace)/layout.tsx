import { commandLinks } from "@/lib/workspace-links";
import { and, eq } from "drizzle-orm";
import { account } from "@/db/schema";
import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";
import { SudoProvider } from "@/components/sudo";
import { CommandPalette, NotificationBell, StopImpersonating, ThemeSelect } from "@/components/platform/workspace-tools";
import { FlaskConical } from "lucide-react";
import { requireSession } from "@/auth/session";
import { Brand } from "@/components/brand";
import { DemoAccess } from "@/components/demo-access";
import { SignOut } from "@/components/sign-out";
import { WorkspaceNav } from "@/components/workspace-nav";
import { canAdminister } from "@/modules/tickets/service";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, session } = await requireSession();
  const db = getDb();
  const settings = await getSettings(db);
  const [credential] = await db.select({ password: account.password }).from(account)
    .where(and(eq(account.userId, user.id), eq(account.providerId, "credential")));
  const demo = Boolean(user.demoWorkspace);
  const impersonating = Boolean(session.impersonatedBy);
  const admin = canAdminister(user);
  const privileged = !demo && !impersonating;
  const allowed = commandLinks.filter(({ href }) => {
    if (href === "/tickets") return settings.flags.tickets || demo;
    if (href === "/admin") return admin;
    if (href === "/admin/manage") return admin && privileged;
    if (href === "/referrals") return privileged && settings.flags.referrals;
    if (href === "/ai") return privileged && settings.flags.ai;
    if (["/developer/webhooks", "/notifications"].includes(href)) return privileged;
    return true;
  }).map(({ href }) => href);
  return (
    <SudoProvider totp={Boolean(user.twoFactorEnabled)} password={Boolean(credential?.password)}><div className="mx-auto min-h-dvh max-w-[100rem] lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20 focus:rounded-lg focus:bg-surface focus:p-3">Skip to content</a>
      <header className="border-b border-line bg-surface lg:border-r lg:border-b-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-3.5 sm:px-8 lg:sticky lg:top-0 lg:min-h-dvh lg:flex-col lg:items-stretch lg:justify-start lg:gap-7 lg:px-4 lg:py-7 xl:px-6">
          <Brand href="/dashboard" name={settings.name} logo={settings.logo_url} />
          <div className="order-2 flex flex-wrap items-center gap-2 lg:order-last lg:mt-auto lg:border-t lg:border-line lg:pt-4">
            {privileged && <NotificationBell />}<SignOut />
          </div>
          <WorkspaceNav admin={admin} allowed={allowed} />
          <div className="order-last flex flex-wrap items-center gap-1 lg:order-none"><CommandPalette allowed={allowed} /><ThemeSelect /></div>
        </div>
      </header>
      <div className="min-w-0">
        {impersonating && <div className="flex items-center justify-between gap-2 border-b border-line bg-accent px-5 py-3"><span>Viewing as {user.name}</span><StopImpersonating /></div>}
      {settings.announcement && !demo && <p className="border-b border-line bg-accent px-5 py-3 text-sm text-accent-foreground">{settings.announcement}</p>}
      {user.demoWorkspace && (
          <div className="border-b border-line bg-accent">
            <div className="mx-auto flex max-w-[75rem] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-2.5 sm:px-8 lg:px-10">
              <span className="flex items-center gap-2 text-sm font-medium text-accent-foreground">
                <FlaskConical size={16} aria-hidden="true" />{user.role === "admin" ? "Demo Admin" : "Demo User"}
              </span>
              <DemoAccess currentRole={user.role} />
            </div>
          </div>
        )}
        <main id="workspace-content" className="mx-auto max-w-[75rem] px-5 py-7 sm:px-8 sm:py-10 lg:px-10">{children}</main>
      </div>
    </div></SudoProvider>
  );
}
