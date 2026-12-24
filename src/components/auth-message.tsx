import Link from "next/link";
import { Button } from "@/components/ui/button";

export function AuthMessage({ title, description, href, action }: {
  title: string; description: string; href: string; action: string;
}) {
  return <section className="auth-card">
    <h1 className="page-title">{title}</h1>
    <p className="page-description">{description}</p>
    <Button asChild className="mt-5"><Link href={href}>{action}</Link></Button>
  </section>;
}
