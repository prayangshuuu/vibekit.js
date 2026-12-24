import Link from "next/link";
import { cn } from "@/lib/utils";

export function SectionNav({ label, items }: {
  label: string;
  items: { title: string; href: string; current?: boolean }[];
}) {
  return <nav aria-label={label} className="section-nav">
    {items.map(({ title, href, current }) => <Link key={href} href={href} aria-current={current ? "page" : undefined}
      className={cn("flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors motion-reduce:transition-none",
        current ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground hover:bg-background hover:text-foreground")}>{title}</Link>)}
  </nav>;
}
