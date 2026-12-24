"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { SignOut } from "./sign-out";

export function MfaGate() {
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <section className="auth-card">
    <h1 className="page-title">Two-factor verification</h1>
    <form className="mt-5 grid gap-4" onSubmit={async (event) => {
      event.preventDefault();
      const code = String(new FormData(event.currentTarget).get("code")).trim();
      setBusy(true);
      setError("");
      try {
        const response = await fetch("/api/v1/auth/mfa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, recovery }) });
        if (!response.ok) throw new Error("The verification code was not accepted.");
        window.location.replace("/dashboard");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Verification failed.");
        setBusy(false);
      }
    }}>
      <label className="label">{recovery ? "Recovery code" : "Authenticator code"}<Input name="code" required autoComplete="one-time-code" inputMode={recovery ? "text" : "numeric"} /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy}>Verify code</Button>
    </form>
    <div className="mt-4 flex flex-wrap justify-between gap-2">
      <button type="button" className="text-link text-sm" onClick={() => setRecovery(!recovery)}>{recovery ? "Use authenticator" : "Use a recovery code"}</button>
      <SignOut />
    </div>
  </section>;
}
