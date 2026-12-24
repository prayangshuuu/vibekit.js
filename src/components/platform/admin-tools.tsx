"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSudo } from "@/components/sudo";
import { Feedback, Field, Form, Section, useAction, useResource } from "./client";

type Settings = { name: string; tagline: string; logo_url: string; announcement: string; daily_tokens: number; flags: Record<string, boolean> };
type Article = { id: string; kind: string; slug: string; category: string; title: string; body: string; published: boolean };

const tools = {
  settings: BrandSettings,
  people: People,
  knowledge: KnowledgeEditor,
  prompts: PromptEditor,
  referrals: ReferralReviews,
};

export function AdminTools({ section }: { section: keyof typeof tools }) {
  const Tool = tools[section];
  return <div className="min-w-0 max-w-3xl"><Tool /></div>;
}

function BrandSettings() {
  const { data, error, refresh } = useResource<Settings>("/api/v1/admin/settings");
  const action = useAction();
  return <Section title="Branding and modules">
    {data && <Form label="Save settings" busy={action.busy} action={async (form) => {
      if (await action.send("/api/v1/admin/settings", "PATCH", {
        name: form.get("name"), tagline: form.get("tagline"), logo_url: form.get("logo_url"), announcement: form.get("announcement"),
        daily_tokens: Number(form.get("daily_tokens")),
        flags: Object.fromEntries(Object.keys(data.flags).map((key) => [key, form.has(key)])),
      })) refresh();
    }}>
      <Field name="name" label="App name" value={data.name} required />
      <Field name="tagline" label="Tagline" value={data.tagline} />
      <Field name="logo_url" label="HTTPS logo URL" type="url" value={data.logo_url} />
      <label className="label">Announcement<textarea name="announcement" className="field" defaultValue={data.announcement} maxLength={400} rows={3} /></label>
      <Field name="daily_tokens" label="Daily AI tokens per account" type="number" value={data.daily_tokens} required />
      <fieldset className="grid gap-2"><legend className="label mb-2">Enabled modules</legend>
        {Object.entries(data.flags).map(([key, enabled]) => <label key={key} className="flex gap-2 text-sm capitalize">
          <input type="checkbox" name={key} defaultChecked={enabled} />{key}</label>)}
      </fieldset>
    </Form>}
    {!data && !error && <p className="hint">Loading settings…</p>}
    <Feedback error={error || action.error} message={action.message} />
  </Section>;
}

function KnowledgeEditor() {
  const data = useResource<Article[]>("/api/v1/admin/content");
  const action = useAction();
  const [editing, setEditing] = useState<Article>();
  return <Section title="FAQ and knowledge base">
    <Form key={editing?.id ?? "new"} label={editing ? "Save article" : "Create article"} busy={action.busy} action={async (form) => {
      if (await action.send(editing ? `/api/v1/admin/content/${editing.id}` : "/api/v1/admin/content", editing ? "PATCH" : "POST", {
        kind: form.get("kind"), slug: form.get("slug"), category: form.get("category"), title: form.get("title"),
        body: form.get("body"), published: form.has("published"),
      })) { data.refresh(); setEditing(undefined); }
    }}>
      <label className="label">Content type<select className="field" name="kind" defaultValue={editing?.kind}><option value="faq">FAQ</option><option value="knowledge">Knowledge base article</option></select></label>
      <Field name="title" label="Title" value={editing?.title} required />
      <Field name="slug" label="URL slug" value={editing?.slug} required />
      <Field name="category" label="Category" value={editing?.category} required />
      <label className="label">Body<textarea name="body" className="field" rows={5} defaultValue={editing?.body} required maxLength={32000} /></label>
      <label className="flex gap-2 text-sm"><input name="published" type="checkbox" defaultChecked={editing?.published} />Publish article</label>
    </Form>
    {editing && <Button variant="ghost" className="w-fit" onClick={() => setEditing(undefined)}>Cancel edit</Button>}
    <Feedback error={action.error || data.error} message={action.message} />
    <ul className="divide-y divide-line">{data.data?.map((row) => <li className="flex items-center justify-between gap-2 py-2" key={row.id}>
      <span className="text-sm">{row.title} · {row.published ? "Published" : "Draft"}</span><Button variant="outline" size="sm" onClick={() => setEditing(row)}>Edit</Button>
    </li>)}</ul>
  </Section>;
}

function PromptEditor() {
  const data = useResource<{ id: string; key: string; title: string; version: number; published: boolean }[]>("/api/v1/admin/prompts");
  const action = useAction();
  return <Section title="Gemini prompts">
    <Form busy={action.busy} label="Save prompt version" action={async (form) => {
      if (await action.send("/api/v1/admin/prompts", "POST", {
        key: form.get("key"), title: form.get("title"), model: form.get("model"),
        template: form.get("template"), published: form.has("published"),
      })) data.refresh();
    }}>
      <Field name="key" label="Prompt key" required />
      <Field name="title" label="Title" required />
      <Field name="model" label="Gemini model ID" required />
      <label className="label">System instructions<textarea className="field" rows={5} name="template" required maxLength={12000} /></label>
      <label className="flex gap-2 text-sm"><input name="published" type="checkbox" />Publish this version</label>
    </Form>
    <Feedback error={action.error || data.error} message={action.message} />
    <ul className="divide-y divide-line">{data.data?.map((row) => <li key={row.id} className="py-2 text-sm">{row.title} · v{row.version} · {row.published ? "Published" : "Draft"}</li>)}</ul>
  </Section>;
}

function People() {
  const data = useResource<{ id: string; name: string; email: string; role: string; banned: boolean }[]>("/api/v1/admin/users");
  const action = useAction();
  const sudo = useSudo();
  const [error, setError] = useState("");
  return <Section title="Manage users">
    <Feedback error={error || action.error || data.error} message={action.message} />
    {data.data?.map((row) => <details key={row.id} className="rounded-lg border border-line p-3">
      <summary className="cursor-pointer wrap-anywhere text-sm font-medium">{row.name} · {row.email} · {row.role}{row.banned ? " · Banned" : ""}</summary>
      <div className="mt-3 grid gap-3">
        <Form label="Apply action" busy={action.busy} action={async (form) => {
          if (await action.send(`/api/v1/admin/users/${row.id}/actions`, "POST", {
            action: form.get("action"), reason: form.get("reason"), ...(form.get("action") === "set_role" ? { role: form.get("role") } : {}),
          })) data.refresh();
        }}>
          <label className="label">Action<select className="field" name="action">
            <option value="revoke_sessions">Revoke sessions</option><option value="set_role">Set role</option>
            <option value="verify_email">Verify email</option><option value="ban">Ban</option><option value="reactivate">Reactivate</option>
          </select></label>
          <label className="label">Role for “Set role”<select className="field" name="role"><option value="user">User</option><option value="admin">Admin</option></select></label>
          <Field name="reason" label="Reason" required />
        </Form>
        {row.role === "user" && !row.banned && <Button className="w-fit" variant="outline" onClick={async () => {
          const response = await sudo("/api/auth/admin/impersonate-user", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: row.id }) });
          if (response.ok) window.location.assign(new URL("/dashboard", window.location.origin));
          else setError("Unable to impersonate this user.");
        }}>Impersonate user</Button>}
      </div>
    </details>)}
  </Section>;
}

function ReferralReviews() {
  const data = useResource<{ id: string; referrerId: string; status: string; reward: number }[]>("/api/v1/admin/referrals");
  const action = useAction();
  return <Section title="Referral reviews">
    {!data.data?.length && <p className="hint">No referral conversions to review.</p>}
    {data.data?.map((row) => <div key={row.id} className="grid gap-2 border-t border-line py-2 text-sm">
      <p className="wrap-anywhere">{row.referrerId} · {row.status} · {row.reward} points</p>
      <div className="flex flex-wrap gap-2">{(row.status === "pending" ? ["approve", "reject"] : row.status === "qualified" ? ["reward"] : []).map((decision) =>
        <Button className="capitalize" key={decision} size="sm" variant="outline" disabled={action.busy} onClick={async () => {
          if (await action.send(`/api/v1/admin/referrals/${row.id}/review`, "POST", { decision })) data.refresh();
        }}>{decision}</Button>)}</div>
    </div>)}
    <Feedback error={action.error || data.error} message={action.message} />
  </Section>;
}
