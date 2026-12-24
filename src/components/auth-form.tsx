"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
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

export function AuthForm({ mode, token, emailEnabled, registrationClosed = false, providers = [], turnstile, passkeys = false }: {
  mode: Mode; token?: string; emailEnabled: boolean; registrationClosed?: boolean;
  providers?: ("google" | "github")[]; turnstile?: string; passkeys?: boolean;
}) {
  const router = useRouter();
  const [challenge, setChallenge] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [otp, setOtp] = useState<"send" | "verify">();
  const [otpEmail, setOtpEmail] = useState("");
  const [captcha, setCaptcha] = useState("");
  const widget = useRef<TurnstileInstance>(null);
  const needsCaptcha = Boolean(turnstile && !challenge && otp !== "verify" && mode !== "reset-password");
  const fetchOptions = captcha ? { headers: { "x-captcha-response": captcha } } : undefined;

  async function alternate(provider: "google" | "github" | "passkey") {
    setPending(true);
    setError("");
    try {
      const result = provider === "passkey" ? await authClient.signIn.passkey()
        : await authClient.signIn.social({ provider, callbackURL: "/dashboard" }, fetchOptions);
      if (result?.error) throw new Error(result.error.message || "Unable to sign in.");
      if (provider === "passkey") window.location.assign(new URL("/dashboard", window.location.origin));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to sign in.");
      widget.current?.reset();
      setCaptcha("");
    } finally {
      setPending(false);
    }
  }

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
      } else if (otp) {
        if (otp === "send") {
          const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }, fetchOptions);
          if (result.error) throw new Error(result.error.message || "Unable to send a code.");
          setOtpEmail(email);
          setOtp("verify");
          return;
        }
        const result = await authClient.signIn.emailOtp({ email: otpEmail, otp: String(input.get("code")).trim() });
        if (result.error) throw new Error(result.error.message || "Unable to sign in with this code.");
        window.location.assign(new URL("/dashboard", window.location.origin));
        return;
      } else if (mode === "register") {
        const result = await authClient.signUp.email({ name: String(input.get("name")).trim(), email, password, callbackURL: "/login" }, fetchOptions);
        if (result.error) throw new Error(result.error.message || "Unable to register.");
        if (emailEnabled) return setNotice("Check your email for a verification link before signing in.");
      } else if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` }, fetchOptions);
        if (result.error) throw new Error(result.error.message || "Unable to request a reset.");
        return setNotice("If there is an account for that address, you’ll receive a reset link.");
      } else if (mode === "reset-password") {
        const result = await authClient.resetPassword({ token, newPassword: password });
        if (result.error) throw new Error(result.error.message || "Unable to reset your password.");
        router.replace("/login");
        return;
      } else {
        const result = await authClient.signIn.email({ email, password }, fetchOptions);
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
      if (needsCaptcha) { widget.current?.reset(); setCaptcha(""); }
      setPending(false);
    }
  }

  return (
    <section className="auth-card">
      <h1 className="page-title">{challenge ? "Two-factor verification" : otp ? "Sign in with an email code" : labels[mode]}</h1>
      {notice ? <p className="mt-5 text-sm" role="status">{notice}</p> : (
        <form onSubmit={submit} className="mt-6 grid gap-4">
          {challenge || otp === "verify" ? (
            <label className="label">{otp ? "Email code" : recovery ? "Recovery code" : "Authenticator code"}
              <Input key={String(recovery)} name="code" required autoComplete="one-time-code" inputMode={recovery ? "text" : "numeric"} />
            </label>
          ) : (
            <>
              {mode === "register" && <label className="label">Name<Input name="name" autoComplete="name" required maxLength={100} /></label>}
              {mode !== "reset-password" && <label className="label">Email<Input name="email" type="email" autoComplete="email" required /></label>}
              {mode !== "forgot-password" && !otp && <label className="label">Password<Input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 12} maxLength={128} required /></label>}
            </>
          )}
          {otp === "verify" && <p className="hint">Enter the code emailed to {otpEmail}.</p>}
          {needsCaptcha && turnstile && <Turnstile ref={widget} siteKey={turnstile} onSuccess={setCaptcha} onExpire={() => setCaptcha("")} onError={() => setCaptcha("")} options={{ size: "flexible" }} />}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={pending || needsCaptcha && !captcha}>{pending ? "Please wait…" : challenge || otp === "verify" ? "Verify code" : otp === "send" ? "Send code" : labels[mode]}</Button>
        </form>
      )}
      {mode === "login" && !challenge && !otp && (providers.length > 0 || passkeys) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {providers.map((provider) => <Button key={provider} type="button" variant="outline" disabled={pending || needsCaptcha && !captcha} onClick={() => alternate(provider)}>Continue with {provider === "github" ? "GitHub" : "Google"}</Button>)}
          {passkeys && <Button type="button" variant="outline" disabled={pending} onClick={() => alternate("passkey")}>Use a passkey</Button>}
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-3 border-t border-line pt-4 text-sm">
        {challenge ? <button type="button" className="text-link cursor-pointer" onClick={() => { setRecovery(!recovery); setError(""); }}>{recovery ? "Use an authenticator code" : "Use a recovery code"}</button> : (
          <>
            {(mode !== "login" || !registrationClosed) && (
              <Link className="text-link" href={mode === "login" ? "/register" : "/login"}>{mode === "login" ? "Create an account" : "Back to sign in"}</Link>
            )}
            {mode === "login" && emailEnabled && (
              <button type="button" className="text-link" onClick={() => { setOtp(otp ? undefined : "send"); setError(""); }}>
                {otp ? "Use password instead" : "Use an email code"}
              </button>
            )}
            {mode === "login" && emailEnabled && !otp && <Link className="text-link" href="/forgot-password">Forgot password?</Link>}
          </>
        )}
      </div>
    </section>
  );
}
