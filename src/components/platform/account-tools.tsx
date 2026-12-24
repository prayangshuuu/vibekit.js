"use client";

import { useState, useEffect } from "react";
import { authClient } from "@/auth/client";
import { Button } from "@/components/ui/button";
import { useSudo } from "@/components/sudo";
import { date, Feedback, Field, Form, Section, useAction, useResource } from "./client";

type SessionRow = { id: string; user_agent: string | null; last_active_at: string; current: boolean };
type ExportRow = { id: string; created_at: string; expires_at: string };
type PasskeyRow = { id: string; name?: string | null };

export function AccountTools() {
  const sessions = useResource<SessionRow[]>("/api/v1/me/sessions");
  const exports = useResource<ExportRow[]>("/api/v1/me/exports");
  const action = useAction();
  const sudo = useSudo();
  const [keyRows, setKeyRows] = useState<PasskeyRow[]>([]);
  const [error, setError] = useState("");
  const [keyName, setKeyName] = useState("");

  useEffect(() => {
    let active = true;
    authClient.passkey.listUserPasskeys().then(({ data }) => { if (active && data) setKeyRows(data); }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function add() {
    const result = await authClient.passkey.addPasskey({ name: keyName.trim() || undefined });
    setError(result?.error?.message ?? "");
    if (!result?.error) {
      const { data } = await authClient.passkey.listUserPasskeys();
      setKeyRows(data ?? []);
    }
  }
  async function download(id: string) {
    const response = await sudo(`/api/v1/me/exports/${id}/download`);
    if (!response.ok) { setError("The export could not be downloaded."); return; }
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "vibekit-export.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="mt-5 grid max-w-3xl gap-5">
    <Section title="Passkeys">
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); void add(); }}>
        <label className="label">Passkey name<input className="field" value={keyName} onChange={(event) => setKeyName(event.target.value)} maxLength={100} /></label>
        <Button type="submit">Add passkey</Button>
      </form>
      {!!keyRows.length && <ul className="divide-y divide-line">{keyRows.map((key) => <li key={key.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <span>{key.name || "Passkey"}</span><Button variant="outline" size="sm" onClick={async () => {
          const response = await sudo("/api/auth/passkey/delete-passkey", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: key.id }) });
          if (response.ok) setKeyRows((rows) => rows.filter((item) => item.id !== key.id));
          else setError("Unable to remove the passkey.");
        }}>Remove</Button>
      </li>)}</ul>}
      <Feedback error={error} />
    </Section>
    <Section title="Active sessions">
      <Feedback error={sessions.error} />
      {!sessions.data && !sessions.error && <p className="hint">Loading sessions…</p>}
      <ul className="divide-y divide-line">{sessions.data?.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <div className="min-w-0"><p className="wrap-anywhere text-sm font-medium">{row.current ? "This session" : row.user_agent || "Other session"}</p><p className="hint">{date(row.last_active_at)}</p></div>
        <Button variant="outline" size="sm" disabled={action.busy} onClick={async () => {
          if (await action.send(`/api/v1/me/sessions/${row.id}`, "DELETE")) {
            if (row.current) window.location.assign(new URL("/login", window.location.origin));
            else sessions.refresh();
          }
        }}>Sign out session</Button>
      </li>)}</ul>
    </Section>
    <Section title="Download your data">
      <p className="hint">Export your personal data as JSON. Downloads expire after seven days.</p>
      <Button className="w-fit" disabled={action.busy} onClick={async () => {
        if (await action.send("/api/v1/me/exports", "POST", {}, crypto.randomUUID())) exports.refresh();
      }}>Create export</Button>
      <Feedback error={exports.error || action.error} message={action.message} />
      <ul className="divide-y divide-line">{exports.data?.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <span className="hint">{date(row.created_at)}</span><Button variant="outline" size="sm" onClick={() => download(row.id)}>Download JSON</Button>
      </li>)}</ul>
    </Section>
  </div>;
}

const abilities = ["profile:read", "tickets:read", "tickets:write", "webhooks:read", "ai:read", "ai:run"];

export function Tokens() {
  const rows = useResource<{ id: string; name: string; abilities: string[]; expires_at: string }[]>("/api/v1/me/tokens");
  const action = useAction();
  const [secret, setSecret] = useState("");
  return <Section title="API tokens">
    <Form label="Create token" busy={action.busy} action={async (data) => {
      const result = await action.send<{ token: string }>("/api/v1/me/tokens", "POST", { name: data.get("name"), abilities: data.getAll("abilities") });
      if (result) { setSecret(result.token); rows.refresh(); }
    }}>
      <Field name="name" label="Token name" required />
      <fieldset className="grid gap-2"><legend className="label mb-2">Scopes</legend>{abilities.map((ability) =>
        <label key={ability} className="flex items-center gap-2 text-sm"><input type="checkbox" name="abilities" value={ability} />{ability}</label>)}</fieldset>
    </Form>
    {secret && <div className="grid gap-2 rounded-lg bg-accent p-3"><p className="hint">Copy this token now. It is shown once.</p><code className="wrap-anywhere">{secret}</code></div>}
    <Feedback error={action.error || rows.error} message={action.message} />
    <ul className="divide-y divide-line">{rows.data?.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
      <div><p>{row.name}</p><p className="hint">{row.abilities.join(", ")} · Expires {date(row.expires_at)}</p></div>
      <Button size="sm" variant="outline" disabled={action.busy} onClick={async () => { if (await action.send(`/api/v1/me/tokens/${row.id}`, "DELETE")) rows.refresh(); }}>Revoke</Button>
    </li>)}</ul>
  </Section>;
}
