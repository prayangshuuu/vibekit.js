"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { statusLabels } from "./tickets";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Props =
  | { mode: "create" }
  | { mode: "reply"; id: string; admin: boolean }
  | { mode: "status"; id: string; currentStatus: keyof typeof statusLabels }
  | { mode: "close"; id: string };

export function TicketForm(props: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);
  const submission = useRef<{ body: string; key: string } | null>(null);
  const label = { create: "Submit ticket", reply: "Send reply", status: "Save status", close: "Close ticket" }[props.mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (props.mode === "close" && !confirmClose) {
      setConfirmClose(true);
      return;
    }
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setNotice("");
    const path = props.mode === "create" ? "/tickets"
      : props.mode === "status" ? `/admin/tickets/${props.id}`
      : props.mode === "close" ? `/tickets/${props.id}/close`
      : `${props.admin ? "/admin" : ""}/tickets/${props.id}/messages`;
    try {
      const body = JSON.stringify(data);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (props.mode === "create") {
        if (submission.current?.body !== body) submission.current = { body, key: crypto.randomUUID() };
        headers["Idempotency-Key"] = submission.current.key;
      }
      const response = await fetch(`/api/v1${path}`, {
        method: props.mode === "status" ? "PATCH" : "POST",
        headers,
        body,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "Unable to save the ticket.");
      if (props.mode === "create") router.push(`/tickets/${result.data.id}`);
      if (props.mode === "reply") {
        form.reset();
        setNotice("Reply sent.");
      }
      if (props.mode === "status") setNotice("Status saved.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save the ticket.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      {props.mode === "create" && <label className="label">Subject<Input name="subject" maxLength={160} required /></label>}
      {(props.mode === "create" || props.mode === "reply") && <label className="label">{props.mode === "create" ? "Describe the issue" : "Reply"}<textarea name="body" className="field" rows={4} maxLength={10000} required /></label>}
      {props.mode === "status" && (
        <label className="label">Ticket status
          <select name="status" className="field" defaultValue={props.currentStatus}>
            {Object.entries(statusLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="hint">{notice}</p>}
      {confirmClose && <p role="status" className="hint">Close this ticket? You’ll still be able to read the conversation.</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy} variant={props.mode === "close" && !confirmClose ? "outline" : "default"}>
          {busy ? "Saving…" : confirmClose ? "Confirm close" : label}
        </Button>
        {confirmClose && (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => { setConfirmClose(false); setError(""); }}>Cancel</Button>
        )}
      </div>
    </form>
  );
}
