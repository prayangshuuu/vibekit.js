"use client";

import { useState } from "react";
import { ArrowRight, ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

type DemoRole = "user" | "admin";

const options = [
  { role: "user", title: "Demo User", description: "Open a ticket and follow replies.", Icon: UserRound },
  { role: "admin", title: "Demo Admin", description: "Work the queue and review activity.", Icon: ShieldCheck },
] as const;

export function DemoAccess({ currentRole, compact = false }: { currentRole?: DemoRole; compact?: boolean }) {
  const [pending, setPending] = useState<DemoRole>();
  const [error, setError] = useState("");

  async function signIn(role: DemoRole) {
    setPending(role);
    setError("");
    try {
      const response = await fetch("/api/auth/sign-in/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? "Too many attempts. Wait a minute and try again." : "Couldn’t open the demo. Try again.");
        setPending(undefined);
        return;
      }
      window.location.assign(role === "admin" ? "/admin" : "/dashboard");
    } catch {
      setError("Couldn’t connect. Check your connection and try again.");
      setPending(undefined);
    }
  }

  if (currentRole) {
    const other = options[currentRole === "user" ? 1 : 0];
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" disabled={Boolean(pending)} onClick={() => signIn(other.role)}>
          {pending ? "Switching…" : `Switch to ${other.title}`} <ArrowRight aria-hidden="true" />
        </Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <section className={cn("demo-card", { "demo-card-compact": compact })} aria-labelledby="demo-heading">
      <h2 id="demo-heading" className="text-xl font-semibold tracking-tight">Try the demo</h2>
      {!compact && <p className="hint mt-1">Open a sample workspace in one click.</p>}
      <div className="demo-options">
        {options.map(({ role, title, description, Icon }) => (
          <button key={role} type="button" onClick={() => signIn(role)} disabled={Boolean(pending)} className="demo-option">
            <span className="demo-icon"><Icon size={19} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{pending === role ? `Opening ${title}…` : title}</span>
              {!compact && <span className="hint mt-0.5 block">{description}</span>}
            </span>
            <ArrowRight size={16} aria-hidden="true" className="demo-arrow" />
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}
