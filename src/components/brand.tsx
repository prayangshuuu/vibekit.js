import { Layers3 } from "lucide-react";
import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex w-fit items-center gap-2.5 font-semibold tracking-tight">
      <span className="grid size-9 place-items-center rounded-lg bg-primary text-white"><Layers3 size={19} aria-hidden="true" /></span>
      vibekit.js
    </Link>
  );
}
