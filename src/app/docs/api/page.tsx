import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { openApi } from "@/modules/platform/openapi";

export default function Page() {
  return <div className="site-frame">
    <header className="site-header"><Brand /></header>
    <main className="mx-auto grid max-w-4xl gap-5 py-10">
      <h1 className="page-title">REST API reference</h1>
      <p className="hint">The base path is <code>/api/v1</code>. Browser mutations use a same-origin session. Supported endpoints also accept scoped bearer tokens.</p>
      <Button asChild className="w-fit"><Link href="/docs/api/openapi.json">OpenAPI 3.1 JSON</Link></Button>
      <ul className="panel divide-y divide-line">
        {Object.entries(openApi.paths ?? {}).flatMap(([path, operations]) =>
          (["get", "post", "patch", "delete"] as const).map((method) => operations[method] ? (
            <li key={method + path} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_1fr]">
              <code className="wrap-anywhere text-sm">{method.toUpperCase()} {path}</code>
              <span className="hint">{operations[method]?.summary}</span>
            </li>
          ) : null))}
      </ul>
    </main>
  </div>;
}
