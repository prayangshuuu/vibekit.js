"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { date, Feedback, Field, Form, Section, useAction, useResource } from "./client";

type Endpoint = { id: string; url: string; subscribed_events: string[]; enabled: boolean };
type Delivery = { id: string; event: string; status: string; attempt_count: number; created_at: string };
type Detail = Delivery & { attempts: { id: string; number: number; httpStatus: number | null; error: string | null; createdAt: string }[] };
const events = ["ticket.created", "ticket.replied", "ticket.closed", "ticket.status_changed"];

export function Webhooks() {
  const endpoints = useResource<Endpoint[]>("/api/v1/webhooks");
  const action = useAction();
  const [selected, setSelected] = useState<Endpoint>();
  const [secret, setSecret] = useState("");
  return <div className="grid items-start gap-5 xl:grid-cols-2">
    <Section title={selected ? "Edit endpoint" : "New endpoint"}>
      <Form key={selected?.id ?? "new"} label={selected ? "Save endpoint" : "Create endpoint"} busy={action.busy} action={async (data) => {
        const result = await action.send<{ signing_secret?: string }>(selected ? `/api/v1/webhooks/${selected.id}` : "/api/v1/webhooks", selected ? "PATCH" : "POST", {
          url: data.get("url"), subscribed_events: data.getAll("events"), enabled: data.has("enabled"),
        });
        if (result) { setSecret(result.signing_secret ?? ""); setSelected(undefined); endpoints.refresh(); }
      }}>
        <Field name="url" label="HTTPS endpoint" type="url" value={selected?.url} required />
        <fieldset className="grid gap-2"><legend className="label mb-2">Events</legend>{events.map((event) =>
          <label key={event} className="flex gap-2 text-sm"><input name="events" type="checkbox" value={event} defaultChecked={selected?.subscribed_events.includes(event) ?? event === "ticket.created"} />{event}</label>)}</fieldset>
        <label className="flex gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={selected?.enabled ?? true} />Enabled</label>
      </Form>
      {selected && <Button variant="ghost" className="w-fit" onClick={() => setSelected(undefined)}>Cancel edit</Button>}
      {secret && <p className="wrap-anywhere rounded-lg bg-accent p-3 text-sm">Copy this signing secret now. <code>{secret}</code></p>}
      <Feedback error={action.error || endpoints.error} message={action.message} />
    </Section>
    <Section title="Registered endpoints">
      {!endpoints.data?.length && <p className="hint">{endpoints.data ? "No webhook endpoints yet." : "Loading endpoints…"}</p>}
      {endpoints.data?.map((endpoint) => <details key={endpoint.id} className="rounded-lg border border-line p-3">
        <summary className="cursor-pointer wrap-anywhere text-sm font-medium">{endpoint.url} · {endpoint.enabled ? "Enabled" : "Disabled"}</summary>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setSelected(endpoint)}>Edit</Button>
          <Button size="sm" variant="outline" onClick={async () => {
            const result = await action.send<{ signing_secret: string }>(`/api/v1/webhooks/${endpoint.id}/rotate-secret`, "POST");
            if (result) setSecret(result.signing_secret);
          }}>Rotate secret</Button>
          <Button size="sm" variant="outline" onClick={async () => {
            if (window.confirm("Delete this endpoint and its delivery history?") &&
              await action.send(`/api/v1/webhooks/${endpoint.id}`, "DELETE")) endpoints.refresh();
          }}>Delete</Button>
        </div>
        <DeliveryList endpoint={endpoint.id} />
      </details>)}
    </Section>
  </div>;
}

function DeliveryList({ endpoint }: { endpoint: string }) {
  const path = `/api/v1/webhooks/${endpoint}/deliveries`;
  const rows = useResource<Delivery[]>(path);
  const action = useAction();
  const [detail, setDetail] = useState<Detail>();
  return <div className="mt-3 grid gap-2">
    <Button className="w-fit" variant="ghost" size="sm" onClick={rows.refresh}>Refresh delivery logs</Button>
    {!rows.data?.length && <p className="hint">No deliveries yet.</p>}
    {rows.data?.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 text-sm">
      <button type="button" className="text-link" onClick={async () => {
        const result = await action.send<Detail>(`${path}/${row.id}`, "GET");
        if (result) setDetail(result);
      }}>{row.event} · {row.status} · {row.attempt_count} attempts</button>
      {row.status === "failed" && <Button size="sm" variant="outline" disabled={action.busy} onClick={async () => {
        if (await action.send(`${path}/${row.id}/retry`, "POST")) rows.refresh();
      }}>Retry delivery</Button>}
    </div>)}
    {detail && <ul className="grid gap-1 rounded-lg bg-accent p-3 text-sm">{detail.attempts.map((attempt) =>
      <li key={attempt.id}>#{attempt.number} · {attempt.httpStatus ?? "—"} · {attempt.error ?? "Success"} · {date(attempt.createdAt)}</li>)}</ul>}
    <Feedback error={action.error || rows.error} />
  </div>;
}
