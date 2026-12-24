import Link from "next/link";
import { ArrowDownToLine } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/page-heading";
import { openApi } from "@/modules/platform/openapi";

const methodStyles = {
  get: "bg-secondary text-muted-foreground",
  post: "bg-[var(--color-status-open-bg)] text-[var(--color-status-open-fg)]",
  patch: "bg-[var(--color-status-waiting-bg)] text-[var(--color-status-waiting-fg)]",
  delete: "bg-destructive/15 text-destructive",
};

const sections = [
  { title: "App and content", resources: ["branding", "faq", "knowledge"] },
  { title: "Accounts and sessions", resources: ["me", "auth"] },
  { title: "Support and activity", resources: ["tickets", "notifications", "referrals"] },
  { title: "Integrations", resources: ["webhooks", "ai"] },
  { title: "Administration", resources: ["admin"] },
];

export default function Page() {
  const paths = Object.entries(openApi.paths ?? {});
  return <div className="site-frame">
    <header className="site-header"><Brand /><Link href="/knowledge" className="text-link text-sm">Knowledge base</Link></header>
    <main className="mx-auto max-w-4xl py-9 sm:py-14">
      <PageHeading title="REST API reference" description="The base path is /api/v1. Browser mutations use a same-origin session. Supported endpoints also accept scoped bearer tokens."
        actions={<Button asChild variant="outline"><Link href="/docs/api/openapi.json"><ArrowDownToLine aria-hidden="true" />OpenAPI 3.1 JSON</Link></Button>} />
      <div className="grid gap-5">
        {sections.map(({ title, resources }) => <section key={title} className="panel">
          <h2 className="panel-heading">{title}</h2>
          <ul className="divide-y divide-line">
            {paths.filter(([path]) => resources.includes(path.split("/")[1])).flatMap(([path, operations]) =>
              (["get", "post", "patch", "delete"] as const).map((method) => operations[method] ? (
                <li key={method + path} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_0.9fr] sm:gap-4 sm:px-5">
                  <div className="flex items-start gap-2.5"><span className={`min-w-[3.8rem] rounded-md px-2 py-0.5 text-center text-xs font-semibold ${methodStyles[method]}`}>{method.toUpperCase()}</span><code className="min-w-0 wrap-anywhere text-sm">{path}</code></div>
                  <span className="hint self-center">{operations[method]?.summary}</span>
                </li>
              ) : null))}
          </ul>
        </section>)}
      </div>
    </main>
  </div>;
}
