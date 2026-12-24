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
import { WorkspaceMenu, WorkspaceNav } from "@/components/workspace-nav";
import { canAdminister } from "@/modules/tickets/service";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0] ?? "").slice(0, 2).toUpperCase();
}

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
    <SudoProvider totp={Boolean(user.twoFactorEnabled)} password={Boolean(credential?.password)}>
      <div className="workspace-frame">
        <a href="#workspace-content" className="skip-link">Skip to content</a>
        <aside className="workspace-sidebar">
          <div className="workspace-sidebar-inner">
            <Brand href="/dashboard" name={settings.name} logo={settings.logo_url} />
            <WorkspaceNav allowed={allowed} />
            <div className="mt-auto grid gap-3 border-t border-line pt-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{getInitials(user.name)}</span>
                <p className="min-w-0 truncate text-sm font-semibold" title={user.name}>{user.name}</p>
              </div>
              <SignOut />
            </div>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="workspace-toolbar">
            <div className="workspace-toolbar-inner">
              <div className="min-w-0 lg:hidden"><Brand href="/dashboard" name={settings.name} logo={settings.logo_url} /></div>
              <CommandPalette allowed={allowed} />
              <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-2">
                {privileged && <NotificationBell />}
                <ThemeSelect />
                <WorkspaceMenu allowed={allowed}><SignOut /></WorkspaceMenu>
              </div>
            </div>
            <div className="border-t border-line px-3 py-1.5 sm:px-6 lg:hidden"><WorkspaceNav allowed={allowed} mobileOnly /></div>
          </header>
          {impersonating && (
            <div className="workspace-banner"><div className="workspace-banner-inner"><span>Viewing as {user.name}</span><StopImpersonating /></div></div>
          )}
          {settings.announcement && !demo && (
            <div className="workspace-banner"><p className="workspace-banner-inner wrap-anywhere">{settings.announcement}</p></div>
          )}
          {user.demoWorkspace && (
            <div className="workspace-banner">
              <div className="workspace-banner-inner">
                <span className="flex items-center gap-2 font-medium"><FlaskConical size={16} aria-hidden="true" />{user.role === "admin" ? "Demo Admin" : "Demo User"}</span>
                <DemoAccess currentRole={user.role} />
              </div>
            </div>
          )}
          <main id="workspace-content" tabIndex={-1} className="workspace-content">{children}</main>
        </div>
      </div>
    </SudoProvider>
  );
}
