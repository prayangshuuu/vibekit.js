"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, LayoutDashboard, LifeBuoy, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/tickets", label: "Support tickets", Icon: LifeBuoy },
  { href: "/settings", label: "Account", Icon: CircleUserRound },
  { href: "/admin", label: "Admin", Icon: ShieldCheck },
];

export function WorkspaceNav({ admin }: { admin: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Workspace" className="order-last -mx-1 flex w-full flex-wrap items-center gap-1 text-sm lg:order-none lg:m-0 lg:grid lg:items-stretch">
      {items.filter(({ href }) => admin || href !== "/admin").map(({ href, label, Icon }) => {
        const active = path === href || path.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={path === href ? "page" : active ? "location" : undefined} className={cn(
            "flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 lg:gap-2.5 font-medium transition-colors",
            active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-background hover:text-foreground",
          )}>
            <Icon size={16} aria-hidden="true" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
