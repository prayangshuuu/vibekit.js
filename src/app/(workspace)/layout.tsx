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
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-7 gap-y-3 px-5 py-4 sm:px-8">
          <Brand href="/dashboard" />
          <WorkspaceNav admin={canAdminister(user)} />
          <SignOut />
        </div>
      </header>
      {user.demoWorkspace && (
        <div className="border-b border-line bg-[#edf3eb]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-2.5 sm:px-8">
            <span className="flex items-center gap-2 text-sm font-medium text-accent-foreground">
              <FlaskConical size={17} aria-hidden="true" />{user.role === "admin" ? "Demo Admin" : "Demo User"}
            </span>
            <DemoAccess currentRole={user.role} />
          </div>
        </div>
      )}
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">{children}</main>
    </>
  );
}
