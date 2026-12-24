"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/auth/client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Mode = "login" | "register" | "forgot-password" | "reset-password";
const labels = {
  login: "Sign in",
  register: "Create an account",
  "forgot-password": "Reset your password",
  "reset-password": "Set a new password",
};

export function AuthForm({ mode, token, emailEnabled, registrationClosed = false }: { mode: Mode; token?: string; emailEnabled: boolean; registrationClosed?: boolean }) {
  const router = useRouter();
  const [challenge, setChallenge] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    const input = new FormData(event.currentTarget);
    const email = String(input.get("email") ?? "").trim();
    const password = String(input.get("password") ?? "");
    try {
      if (challenge) {
        const code = String(input.get("code")).trim();
        const result = recovery ? await authClient.twoFactor.verifyBackupCode({ code }) : await authClient.twoFactor.verifyTotp({ code });
        if (result.error) throw new Error(result.error.message || "Unable to verify the code.");
      } else if (mode === "register") {
        const result = await authClient.signUp.email({ name: String(input.get("name")).trim(), email, password, callbackURL: "/login" });
        if (result.error) throw new Error(result.error.message || "Unable to register.");
        if (emailEnabled) return setNotice("Check your email for a verification link before signing in.");
      } else if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` });
        if (result.error) throw new Error(result.error.message || "Unable to request a reset.");
        return setNotice("If there is an account for that address, you’ll receive a reset link.");
      } else if (mode === "reset-password") {
        const result = await authClient.resetPassword({ token, newPassword: password });
        if (result.error) throw new Error(result.error.message || "Unable to reset your password.");
        router.replace("/login");
        return;
      } else {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) throw new Error(result.error.message || "Unable to sign in.");
        if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) {
          setChallenge(true);
          return;
        }
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-card">
      <h1 className="page-title">{challenge ? "Two-factor verification" : labels[mode]}</h1>
      {notice ? <p className="mt-5 text-sm" role="status">{notice}</p> : (
        <form onSubmit={submit} className="mt-6 grid gap-4">
          {challenge ? (
            <label className="label">{recovery ? "Recovery code" : "Authenticator code"}
              <Input key={String(recovery)} name="code" required autoComplete="one-time-code" inputMode={recovery ? "text" : "numeric"} />
            </label>
          ) : (
            <>
              {mode === "register" && <label className="label">Name<Input name="name" autoComplete="name" required maxLength={100} /></label>}
              {mode !== "reset-password" && <label className="label">Email<Input name="email" type="email" autoComplete="email" required /></label>}
              {mode !== "forgot-password" && <label className="label">Password<Input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 12} maxLength={128} required /></label>}
            </>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={pending}>{pending ? "Please wait…" : challenge ? "Verify code" : labels[mode]}</Button>
        </form>
      )}
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-3 border-t border-line pt-4 text-sm">
        {challenge ? <button type="button" className="text-link cursor-pointer" onClick={() => { setRecovery(!recovery); setError(""); }}>{recovery ? "Use an authenticator code" : "Use a recovery code"}</button> : (
          <>
            {(mode !== "login" || !registrationClosed) && (
              <Link className="text-link" href={mode === "login" ? "/register" : "/login"}>{mode === "login" ? "Create an account" : "Back to sign in"}</Link>
            )}
            {mode === "login" && emailEnabled && <Link className="text-link" href="/forgot-password">Forgot password?</Link>}
          </>
        )}
      </div>
    </section>
  );
}
