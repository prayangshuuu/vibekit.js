"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Cable, CircleUserRound, Gift, LayoutDashboard, LifeBuoy, Menu, ShieldCheck, Sparkles, X } from "lucide-react";
import { useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const groups = [
  { label: "Workspace", items: [
    { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
    { href: "/tickets", label: "Support tickets", Icon: LifeBuoy },
    { href: "/settings", label: "Account", Icon: CircleUserRound },
    { href: "/admin", label: "Admin", Icon: ShieldCheck },
  ] },
  { label: "Tools", items: [
    { href: "/ai", label: "AI workspace", Icon: Sparkles },
    { href: "/referrals", label: "Referrals", Icon: Gift },
    { href: "/knowledge", label: "Knowledge base", Icon: BookOpen },
    { href: "/developer/webhooks", label: "Webhooks", Icon: Cable },
  ] },
];

type NavItem = (typeof groups)[number]["items"][number];

function NavLink({ item: { href, label, Icon }, current, mobile, dialog }: {
  item: NavItem; current: string; mobile?: boolean; dialog?: RefObject<HTMLDialogElement | null>;
}) {
  const active = current === href || current.startsWith(`${href}/`);
  return <Link href={href} aria-current={current === href ? "page" : active ? "location" : undefined}
    onClick={dialog ? () => dialog.current?.close() : undefined}
    className={cn("flex min-w-0 items-center rounded-lg font-medium transition-colors motion-reduce:transition-none",
      mobile ? "min-h-10 shrink-0 justify-center gap-1.5 px-2.5 text-center text-xs whitespace-nowrap sm:flex-1 sm:text-sm" : "min-h-10 gap-2.5 px-2.5 py-2 text-sm",
      active ? "bg-secondary font-semibold text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-muted-foreground hover:bg-background/60 hover:text-foreground")}>
    <Icon size={16} className={cn("shrink-0", active && "text-primary", mobile && "hidden sm:block")} aria-hidden="true" />{label}
  </Link>;
}

export function WorkspaceNav({ allowed, mobileOnly = false }: { allowed: string[]; mobileOnly?: boolean }) {
  const current = usePathname();
  return <nav aria-label="Workspace" className={mobileOnly ? "min-w-0 lg:hidden" : "hidden min-w-0 lg:block"}>
    <div className="flex gap-1 overflow-x-auto lg:hidden">
      {groups[0].items.filter(({ href }) => allowed.includes(href)).map((item) =>
        <NavLink key={item.href} current={current} item={item} mobile />)}
    </div>
    <div className="hidden gap-6 lg:grid">
      {groups.map(({ label, items }) => {
        const links = items.filter(({ href }) => allowed.includes(href));
        return links.length > 0 && <div key={label}>
          <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
          <div className="grid gap-0.5">{links.map((item) => <NavLink key={item.href} current={current} item={item} />)}</div>
        </div>;
      })}
    </div>
  </nav>;
}

export function WorkspaceMenu({ allowed, children }: { allowed: string[]; children: React.ReactNode }) {
  const current = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className="lg:hidden">
    <Button variant="ghost" size="icon" aria-label="Open workspace menu" onClick={() => dialog.current?.showModal()}>
      <Menu aria-hidden="true" />
    </Button>
    <dialog ref={dialog} aria-labelledby="workspace-menu-title" className="workspace-dialog">
      <header className="dialog-heading">
        <h2 id="workspace-menu-title" className="text-lg font-semibold">Workspace menu</h2>
        <Button variant="ghost" size="icon" aria-label="Close workspace menu" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></Button>
      </header>
      <div className="grid gap-1 px-4 py-3">
        {groups.flatMap(({ items }) => items.filter(({ href }) => allowed.includes(href))).map((item) =>
          <NavLink key={item.href} item={item} current={current} dialog={dialog} />)}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">{children}</footer>
    </dialog>
  </div>;
}
