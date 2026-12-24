"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSudo } from "@/components/sudo";

export function useResource<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(path, { signal: controller.signal }).then(async (response) => {
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "Unable to load.");
      setData(payload.data as T);
      setError("");
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to load.");
    });
    return () => controller.abort();
  }, [path, revision]);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  return { data, error, refresh };
}

export function useAction() {
  const request = useSudo();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const send = useCallback(async <T,>(path: string, method: string, data?: unknown, key?: string): Promise<T | undefined> => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await request(path, {
        method, headers: { "Content-Type": "application/json", ...(key ? { "Idempotency-Key": key } : {}) },
        ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
      });
      if (response.status === 204) { setMessage("Saved."); return true as T; }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "The request failed.");
      if (method !== "GET") setMessage("Saved.");
      return result.data as T;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to complete the request.");
    } finally { setBusy(false); }
  }, [request]);
  return { send, busy, message, error };
}

export function Feedback({ error, message }: { error?: string; message?: string }) {
  return error ? <p role="alert" className="form-message bg-destructive/8 text-destructive"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{error}</p>
    : message ? <p role="status" className="form-message bg-accent text-accent-foreground"><CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{message}</p> : null;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="panel grid min-w-0 gap-4 p-5 sm:p-6"><h2 className="text-lg font-semibold tracking-tight">{title}</h2>{children}</section>;
}

export function Form({ children, action, label, busy }: {
  children: ReactNode; action: (data: FormData) => void | Promise<void>; label: string; busy?: boolean;
}) {
  return <form aria-busy={busy} className="grid gap-4" onSubmit={(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void action(new FormData(event.currentTarget));
  }}>
    {children}<div className="control-group"><Button type="submit" disabled={busy}>{busy ? "Please wait…" : label}</Button></div>
  </form>;
}

export function Field({ name, label, value, type = "text", required = false }: { name: string; label: string; value?: string | number; type?: string; required?: boolean }) {
  return <label className="label">{label}<Input name={name} type={type} defaultValue={value} required={required} /></label>;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="empty-note" role="status">{children}</p>;
}

export function date(value: string) { return new Date(value).toLocaleString(); }
