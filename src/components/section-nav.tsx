import Link from "next/link";
import { cn } from "@/lib/utils";

export function SectionNav({ label, items }: {
  label: string;
  items: { title: string; href: string; current?: boolean }[];
}) {
  return <nav aria-label={label} className="section-nav">
    {items.map(({ title, href, current }) => <Link key={href} href={href} aria-current={current ? "page" : undefined}
      className={cn("flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors motion-reduce:transition-none",
        current ? "bg-secondary font-semibold text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-muted-foreground hover:bg-background/60 hover:text-foreground")}>{title}</Link>)}
  </nav>;
}
