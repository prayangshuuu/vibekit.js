"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { date, EmptyNote, Feedback, Form, Section, useAction, useResource } from "./client";

type Run = { id: string; input: string; result: string | null; status: string; cacheHit: boolean; inputTokens: number; outputTokens: number; errorCode: string | null; createdAt: string };

export function AiWorkspace() {
  const prompts = useResource<{ key: string; title: string }[]>("/api/v1/ai/prompts");
  const runs = useResource<Run[]>("/api/v1/ai/runs");
  const action = useAction();
  const attempt = useRef<{ fingerprint: string; key: string } | undefined>(undefined);
  return <div className="grid items-start gap-5 xl:grid-cols-2">
    <Section title="New run">
      {prompts.data?.length ? <Form busy={action.busy} label="Run prompt" action={async (form) => {
        const input = { prompt_key: form.get("prompt"), input: form.get("input") };
        const fingerprint = JSON.stringify(input);
        if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, key: crypto.randomUUID() };
        if (await action.send("/api/v1/ai/runs", "POST", input, attempt.current.key)) { attempt.current = undefined; runs.refresh(); }
      }}>
        <label className="label">Published prompt<select name="prompt" className="field">{prompts.data.map((prompt) => <option key={prompt.key} value={prompt.key}>{prompt.title}</option>)}</select></label>
        <label className="label">Your question<textarea name="input" className="field" rows={6} required maxLength={8000} /></label>
      </Form> : !prompts.error && <EmptyNote>{prompts.data ? "No prompts have been published." : "Loading prompts…"}</EmptyNote>}
      <Feedback error={action.error || prompts.error} />
    </Section>
    <Section title="Recent runs">
      <Button className="w-fit" size="sm" variant="outline" onClick={runs.refresh}>Refresh history</Button>
      {!runs.error && !runs.data?.length && <EmptyNote>{runs.data ? "No runs yet. Run a prompt to start your history." : "Loading run history…"}</EmptyNote>}
      {runs.data?.map((run) => <details className="rounded-lg border border-line p-3" key={run.id}>
        <summary className="cursor-pointer wrap-anywhere text-sm font-medium">{run.input.slice(0, 110)} · <span className="capitalize">{run.status}</span>{run.cacheHit ? " · Cached" : ""}</summary>
        <p className="hint mt-2">{date(run.createdAt)} · {run.inputTokens + run.outputTokens} tokens</p>
        <p className="mt-2 wrap-anywhere whitespace-pre-wrap text-sm">{run.result ?? (run.errorCode ? "This run could not finish." : "This run is still processing.")}</p>
      </details>)}
      <Feedback error={runs.error} />
    </Section>
  </div>;
}

export function Referrals() {
  const data = useResource<{ url: string; clicks: number; signups: number; qualified: number; rewarded: number; points: number }>("/api/v1/referrals/me");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const url = data.data ? new URL(data.data.url, window.location.origin).href : "";
  return <Section title="Your referral link">
    {data.data ? <>
      <div className="flex flex-wrap items-end gap-2">
        <label className="label min-w-52 flex-1">Link to share<input className="field" value={url} readOnly onFocus={(event) => event.currentTarget.select()} /></label>
        <Button variant="outline" onClick={async () => {
          try { await navigator.clipboard.writeText(url); setCopyStatus("copied"); }
          catch { setCopyStatus("failed"); }
        }}><Copy aria-hidden="true" />Copy link</Button>
      </div>
      <Feedback message={copyStatus === "copied" ? "Link copied." : undefined}
        error={copyStatus === "failed" ? "Select the link and copy it manually." : undefined} />
      <dl className="grid grid-cols-2 divide-line overflow-hidden rounded-lg border border-line text-sm sm:grid-cols-5 sm:divide-x">
        {Object.entries({ Clicks: data.data.clicks, Signups: data.data.signups, Qualified: data.data.qualified, Rewarded: data.data.rewarded, Points: data.data.points })
          .map(([label, value]) => <div key={label} className="px-3.5 py-3"><dt className="hint">{label}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd></div>)}
      </dl>
    </> : !data.error && <EmptyNote>Loading referral link…</EmptyNote>}
    <Feedback error={data.error} />
  </Section>;
}

type Notification = { id: string; title: string; message: string; actionPath: string | null; readAt: string | null; createdAt: string };

export function NotificationList() {
  const data = useResource<Notification[]>("/api/v1/notifications");
  const action = useAction();
  function refresh() {
    data.refresh();
    window.dispatchEvent(new Event("vibekit:notifications"));
  }
  return <Section title="Activity">
    {data.data?.some((row) => !row.readAt) && <Button variant="outline" size="sm" className="w-fit" disabled={action.busy} onClick={async () => {
      if (await action.send("/api/v1/notifications/read-all", "POST")) refresh();
    }}>Mark all as read</Button>}
    {!data.error && !data.data?.length && <EmptyNote>{data.data ? "No notifications yet." : "Loading notifications…"}</EmptyNote>}
    <ul className="divide-y divide-line">{data.data?.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium wrap-anywhere">{!row.readAt && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" role="img" />}{row.title}</p>
        <p className="hint wrap-anywhere">{row.message} · {date(row.createdAt)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {row.actionPath?.startsWith("/") && !row.actionPath.startsWith("//") && <Link className="text-link text-sm" href={row.actionPath}>View</Link>}
        {!row.readAt && <Button size="sm" variant="outline" disabled={action.busy} onClick={async () => {
          if (await action.send(`/api/v1/notifications/${row.id}`, "PATCH", { read: true })) refresh();
        }}>Mark read</Button>}
      </div>
    </li>)}</ul>
    <Feedback error={data.error || action.error} />
  </Section>;
}
