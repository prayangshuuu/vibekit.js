import { Layers3 } from "lucide-react";
import Link from "next/link";

export function Brand({ href = "/", name = "vibekit.js", logo }: { href?: string; name?: string; logo?: string }) {
  return (
    <Link href={href} className="inline-flex min-w-0 max-w-full w-fit items-center gap-2.5 font-semibold tracking-tight">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary/25 bg-primary/15 text-primary">{logo ? <span aria-hidden="true" className="size-6 rounded bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${JSON.stringify(logo)})` }} /> : <Layers3 size={17} aria-hidden="true" />}</span>
      <span className="truncate">{name}</span>
    </Link>
  );
}
