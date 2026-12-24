import Link from "next/link";
import { BookOpen, ChevronDown, Search } from "lucide-react";
import { getDb } from "@/db/client";
import { listContent } from "@/modules/platform/api";
import { getSettings } from "@/modules/platform/settings";
import { Brand } from "@/components/brand";
import { PageHeading } from "@/components/page-heading";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export async function Knowledge({ kind, query }: { kind: "faq" | "knowledge"; query?: string }) {
  const db = getDb();
  const [result, branding] = await Promise.all([listContent(db, kind, { q: query?.slice(0, 160) }), getSettings(db)]);
  const title = kind === "faq" ? "Frequently asked questions" : "Knowledge base";
  return <div className="site-frame">
    <header className="site-header">
      <Brand name={branding.name} logo={branding.logo_url} />
      <Link className="text-link text-sm" href={kind === "faq" ? "/knowledge" : "/faq"}>{kind === "faq" ? "Knowledge base" : "FAQ"}</Link>
    </header>
    <main className="mx-auto max-w-3xl py-9 sm:py-14">
      <PageHeading title={title} description={kind === "faq" ? "Find answers to common questions." : "Browse published support articles."} />
      <form className="mb-5 flex flex-wrap gap-2" action={`/${kind}`}>
        <Input aria-label={`Search ${title.toLowerCase()}`} name="q" defaultValue={query} placeholder="Search articles" className="min-w-0 flex-1" />
        <Button type="submit"><Search aria-hidden="true" />Search</Button>
      </form>
      {result.length ? <div className="panel divide-y divide-line">
        {result.map((row) => <details className="group" key={row.id}>
          <summary className="article-summary flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold wrap-anywhere sm:px-5">
            {row.title}<ChevronDown size={17} aria-hidden="true" className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="border-t border-line px-4 py-4 sm:px-5">
            <p className="hint">{row.category}</p>
            <p className="mt-2 max-w-[70ch] text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{row.body}</p>
          </div>
        </details>)}
      </div> : <div className="panel p-6 sm:p-8">
        <span className="mb-3 grid size-10 place-items-center rounded-xl bg-accent text-primary" aria-hidden="true"><BookOpen size={20} /></span>
        <p className="font-medium">{query ? "No matching articles" : "No articles published yet"}</p>
        <p className="hint mt-1">{query ? "Try a different search term or clear the filter." : "Published articles from your workspace will appear here."}</p>
        {query && <Link className="text-link mt-3 inline-block text-sm" href={`/${kind}`}>Clear search</Link>}
      </div>}
    </main>
  </div>;
}
