"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Requester = (path: string, init?: RequestInit) => Promise<Response>;
const Sudo = createContext<Requester>(fetch);

export function useSudo() { return useContext(Sudo); }

export function SudoProvider({ children, totp, password }: { children: ReactNode; totp: boolean; password: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const challenge = useRef<{ result: Promise<boolean>; finish: (ok: boolean) => void } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function finish(ok: boolean) {
    challenge.current?.finish(ok);
    challenge.current = null;
    setError("");
    dialog.current?.querySelector("form")?.reset();
    if (dialog.current?.open) dialog.current.close();
  }

  const request = useCallback<Requester>(async (path, init) => {
    const response = await fetch(path, init);
    if (response.status !== 403) return response;
    const body = await response.clone().json().catch(() => null);
    if (body?.error?.code !== "sudo_required" && body?.code !== "SUDO_REQUIRED") return response;
    if (!challenge.current) {
      let complete!: (ok: boolean) => void;
      const result = new Promise<boolean>((resolve) => { complete = resolve; });
      challenge.current = { result, finish: complete };
      dialog.current?.showModal();
    }
    const ok = await challenge.current.result;
    return ok ? fetch(path, init) : response;
  }, []);

  return <Sudo.Provider value={request}>{children}
    <dialog ref={dialog} onCancel={() => finish(false)} aria-labelledby="sudo-title"
      className="panel fixed top-1/2 left-1/2 m-0 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 p-6 backdrop:bg-black/50">
      <h2 id="sudo-title" className="text-xl font-semibold">Verify your identity</h2>
      <p className="hint mt-2">Your form will stay open while you verify.</p>
      <form className="mt-4 grid gap-4" onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
          const response = await fetch("/api/v1/auth/sudo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
          if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error?.message ?? "Verification failed.");
          }
          finish(true);
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "Verification failed.");
        } finally { setBusy(false); }
      }}>
        {password && <label className="label">Current password<Input name="password" type="password" autoComplete="current-password" required /></label>}
        {!password && !totp && <p className="hint">Enable two-factor authentication in Account settings before using this action.</p>}
        {totp && <label className="label">Authenticator code<Input name="code" inputMode="numeric" autoComplete="one-time-code" required /></label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2"><Button type="submit" disabled={busy || !password && !totp}>Verify</Button><Button type="button" variant="outline" onClick={() => finish(false)}>Cancel</Button></div>
      </form>
    </dialog>
  </Sudo.Provider>;
}
