import Link from "next/link";
import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";
import { connection } from "next/server";
import { ArrowRight, Code2, LifeBuoy, ShieldCheck } from "lucide-react";
import { quickDemoEnabled } from "@/auth/demo-config";
import { Brand } from "@/components/brand";
import { DemoAccess } from "@/components/demo-access";
import { TicketStatus } from "@/components/tickets";
import { Button } from "@/components/ui/button";

const included = [
  { icon: ShieldCheck, title: "Accounts", description: "Email sign-in, password resets and two-factor authentication." },
  { icon: LifeBuoy, title: "Support desk", description: "Open a ticket, follow the conversation and close it when you’re done." },
  { icon: Code2, title: "TypeScript API", description: "Use the same ticket and account logic from your UI and your API." },
];

function TicketPreview() {
  return (
    <figure className="preview-stage min-w-0">
      <div className="preview-window">
        <div className="flex items-center justify-between gap-3 border-b border-white/12 px-4 py-3 text-sm sm:px-5">
          <span className="flex items-center gap-2 font-medium"><LifeBuoy size={16} aria-hidden="true" /> Support tickets</span>
          <figcaption className="font-mono text-xs text-muted-foreground">Example ticket</figcaption>
        </div>
        <div className="preview-paper">
          <div className="flex items-start justify-between gap-2">
            <h2 className="max-w-[16ch] text-xl leading-tight font-semibold tracking-tight sm:text-2xl">Update my notification email</h2>
            <TicketStatus status="resolved" />
          </div>
          <div className="mt-5 grid gap-3 border-t border-line pt-4">
            <div className="flex gap-2.5">
              <span className="preview-avatar" aria-hidden="true">DU</span>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Demo User</p>
                <p className="hint leading-relaxed">Where can I see which email is connected to my account?</p>
              </div>
            </div>
            <div className="flex gap-2.5 rounded-lg bg-accent px-3 py-2.5">
              <span className="preview-avatar bg-primary! text-primary-foreground!" aria-hidden="true">DA</span>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Demo Admin</p>
                <p className="hint leading-relaxed">Open Account settings to see the email linked to your profile.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default async function Home() {
  await connection();
  const settings = await getSettings(getDb());
  const demo = quickDemoEnabled();
  const registrationOpen = process.env.VIBEKIT_DEMO_MODE !== "true" && settings.flags.registrations;
  return (
    <div className="site-frame">
      <header className="site-header">
        <Brand name={settings.name} logo={settings.logo_url} />
        <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
      </header>
      {settings.announcement && <p className="mt-4 rounded-lg bg-accent p-3 text-sm text-accent-foreground">{settings.announcement}</p>}
      <main>
        <section className="home-lead">
          <div className="min-w-0">
            <h1 className="home-title">Your next<br className="hidden lg:block" /> TypeScript app.</h1>
            <p className="home-summary">{settings.tagline || "Start with accounts, an admin workspace and a support desk. Build your features on top."}</p>
            {demo && <DemoAccess compact />}
            {registrationOpen && (
              <Link className="home-register text-link" href="/register">Create an account <ArrowRight size={16} aria-hidden="true" /></Link>
            )}
          </div>
          <TicketPreview />
        </section>
        <section className="home-includes" aria-labelledby="included">
          <h2 id="included" className="text-lg font-semibold tracking-tight">What’s included</h2>
          <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
            {included.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-3">
                <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                <div><h3 className="text-sm font-semibold">{title}</h3><p className="hint mt-1 leading-relaxed">{description}</p></div>
              </li>
            ))}
          </ul>
        </section>
        <nav aria-label="Resources" className="flex flex-wrap gap-4 border-t border-line py-4 text-sm">
          <Link className="text-link" href="/faq">FAQ</Link><Link className="text-link" href="/knowledge">Knowledge base</Link><Link className="text-link" href="/docs/api">API docs</Link>
        </nav>
      </main>
    </div>
  );
}
