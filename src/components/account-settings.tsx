"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { authClient } from "@/auth/client";
import { Button } from "./ui/button";
import { useSudo } from "./sudo";
import { Input } from "./ui/input";

function SettingsForm({ title, explanation, submitLabel, action, children, destructive = false }: {
  title: string;
  explanation?: string;
  submitLabel: string;
  action: (data: FormData) => Promise<string>;
  children: ReactNode;
  destructive?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError("");
    setMessage("");
    try {
      setMessage(await action(new FormData(form)));
      form.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save changes.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {explanation && <p className="hint mt-1">{explanation}</p>}
      <form className="mt-4 grid gap-4" onSubmit={submit}>
        {children}
        {message && <p role="status" className="hint">{message}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-fit" variant={destructive ? "destructive" : "default"} disabled={pending}>{pending ? "Please wait…" : submitLabel}</Button>
      </form>
    </section>
  );
}

function check(result: { error: { message?: string } | null }) {
  if (result.error) throw new Error(result.error.message || "Unable to complete the request.");
}

export function AccountSettings({ name, email, enabled, emailEnabled, requiredMfa }: {
  name: string; email: string; enabled: boolean; emailEnabled: boolean; requiredMfa: boolean;
}) {
  const router = useRouter();
  const sudo = useSudo();

  async function authenticatedChange(path: string, input: object) {
    const response = await sudo(`/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Unable to complete the request.");
    }
  }
  const [enrollment, setEnrollment] = useState<{ totpURI: string; backupCodes: string[] } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const password = (data: FormData) => String(data.get("password") ?? "");

  return (
    <div className="grid max-w-3xl gap-5">
      <SettingsForm title="Profile" explanation={email} submitLabel="Save profile" action={async (data) => {
        const value = String(data.get("name")).trim();
        if (!value) throw new Error("Enter your name.");
        check(await authClient.updateUser({ name: value }));
        router.refresh();
        return "Profile saved.";
      }}>
        <label className="label">Name<Input autoComplete="name" name="name" defaultValue={name} required maxLength={100} /></label>
      </SettingsForm>
      <SettingsForm title="Change password" submitLabel="Change password" action={async (data) => {
        await authenticatedChange("change-password", { currentPassword: password(data), newPassword: String(data.get("newPassword")), revokeOtherSessions: true });
        return "Password changed. Other sessions were signed out.";
      }}>
        <label className="label">Current password<Input name="password" type="password" autoComplete="current-password" required /></label>
        <label className="label">New password<Input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
      </SettingsForm>
      {enrollment ? (
        <SettingsForm key="enroll" title="Connect your authenticator" submitLabel="Verify and enable" action={async (data) => {
          check(await authClient.twoFactor.verifyTotp({ code: String(data.get("code")).trim() }));
          setRecoveryCodes(enrollment.backupCodes);
          setEnrollment(null);
          router.refresh();
          return "";
        }}>
          <p className="hint">In your authenticator app, add a time-based account and paste this setup key.</p>
          <code className="break-all rounded-md bg-background p-2 text-sm">{new URL(enrollment.totpURI).searchParams.get("secret")}</code>
          <label className="label">Authenticator code<Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></label>
        </SettingsForm>
      ) : enabled && requiredMfa ? (
        <section className="panel p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight">Two-factor authentication</h2>
          <p className="hint mt-1">Your authenticator is on. Admin accounts require two-factor authentication.</p>
        </section>
      ) : (
        <SettingsForm key={String(enabled)} title="Two-factor authentication" explanation={enabled ? "Your authenticator is enabled." : "Use an authenticator app to protect your account."} submitLabel={enabled ? "Disable two-factor authentication" : "Set up two-factor authentication"} action={async (data) => {
          if (enabled) {
            check(await authClient.twoFactor.disable({ password: password(data) }));
            setRecoveryCodes([]);
            router.refresh();
            return "Two-factor authentication disabled.";
          }
          const result = await authClient.twoFactor.enable({ password: password(data) });
          check(result);
          if (result.data?.method === "totp") setEnrollment(result.data);
          return "";
        }}>
          <label className="label">Current password<Input name="password" type="password" autoComplete="current-password" required /></label>
        </SettingsForm>
      )}
      {recoveryCodes.length > 0 && (
        <section className="panel p-5">
          <h2 className="text-lg font-semibold tracking-tight">Recovery codes</h2>
          <p className="hint mt-1">Save these somewhere safe. Each code can be used once.</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm wrap-anywhere">{recoveryCodes.map((code) => <li key={code}>{code}</li>)}</ul>
          <Button className="mt-4" variant="outline" onClick={() => setRecoveryCodes([])}>Hide recovery codes</Button>
        </section>
      )}
      <SettingsForm title="Delete account" explanation="Permanently delete your account and its support tickets." submitLabel="Delete account" destructive action={async (data) => {
        if (data.get("confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
        await authenticatedChange("delete-user", { password: password(data), callbackURL: "/" });
        if (emailEnabled) return "Check your email to confirm deletion.";
        router.replace("/");
        router.refresh();
        return "";
      }}>
        <label className="label">Current password<Input name="password" type="password" autoComplete="current-password" required /></label>
        <label className="label">Type DELETE to confirm<Input name="confirm" autoComplete="off" required /></label>
      </SettingsForm>
    </div>
  );
}
