import { FlaskConical } from "lucide-react";
import { requireSession } from "@/auth/session";
import { Brand } from "@/components/brand";
import { DemoAccess } from "@/components/demo-access";
import { SignOut } from "@/components/sign-out";
import { WorkspaceNav } from "@/components/workspace-nav";
import { canAdminister } from "@/modules/tickets/service";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return (
    <div className="mx-auto min-h-dvh max-w-[100rem] lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20 focus:rounded-lg focus:bg-surface focus:p-3">Skip to content</a>
      <header className="border-b border-line bg-surface lg:border-r lg:border-b-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-3.5 sm:px-8 lg:sticky lg:top-0 lg:min-h-dvh lg:flex-col lg:items-stretch lg:justify-start lg:gap-7 lg:px-4 lg:py-7 xl:px-6">
          <Brand href="/dashboard" />
          <div className="order-2 lg:order-last lg:mt-auto lg:border-t lg:border-line lg:pt-4"><SignOut /></div>
          <WorkspaceNav admin={canAdminister(user)} />
        </div>
      </header>
      <div className="min-w-0">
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
    </div>
  );
}
