import Link from "next/link";
import { getDb } from "@/db/client";
import { listContent } from "@/modules/platform/api";
import { Brand } from "@/components/brand";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export async function Knowledge({ kind, query }: { kind: "faq" | "knowledge"; query?: string }) {
  const result = await listContent(getDb(), kind, { q: query?.slice(0, 160) });
  const title = kind === "faq" ? "Frequently asked questions" : "Knowledge base";
  return <div className="site-frame">
    <header className="site-header"><Brand /><Link className="text-link" href={kind === "faq" ? "/knowledge" : "/faq"}>{kind === "faq" ? "Knowledge base" : "FAQ"}</Link></header>
    <main className="mx-auto grid max-w-3xl gap-5 py-10">
      <h1 className="page-title">{title}</h1>
      <form className="flex gap-2" action={`/${kind}`}>
        <Input aria-label={`Search ${title.toLowerCase()}`} name="q" defaultValue={query} placeholder="Search" />
        <Button type="submit">Search</Button>
      </form>
      {result.map((row) => <details className="panel p-5" key={row.id}>
        <summary className="cursor-pointer font-semibold">{row.title}</summary>
        <p className="hint mt-2">{row.category}</p>
        <p className="mt-3 wrap-anywhere whitespace-pre-wrap">{row.body}</p>
      </details>)}
      {!result.length && <p className="panel p-5 hint">{query ? "No articles match your search." : "No articles have been published yet."}</p>}
    </main>
  </div>;
}
