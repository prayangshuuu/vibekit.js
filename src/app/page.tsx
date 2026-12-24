import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, KeyRound, LifeBuoy, ShieldCheck } from "lucide-react";
import { quickDemoEnabled } from "@/auth/demo-config";
import { Brand } from "@/components/brand";
import { DemoAccess } from "@/components/demo-access";
import { Button } from "@/components/ui/button";

const features = [
  { icon: KeyRound, title: "Accounts", description: "Email sign-in and authenticator-based two-factor protection." },
  { icon: LifeBuoy, title: "Support", description: "Open tickets and follow replies from the dashboard." },
  { icon: ShieldCheck, title: "Admin", description: "Manage the support queue and review changes in the audit log." },
];

export default async function Home() {
  await connection();
  const demo = quickDemoEnabled();
  const registrationOpen = process.env.VIBEKIT_DEMO_MODE !== "true";
  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-5 sm:px-8">
      <header className="flex items-center justify-between border-b border-line py-5">
        <Brand />
        <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
      </header>
      <main>
        <section className={demo ? "landing-grid md:grid-cols-[1.5fr_1fr]" : "landing-grid"}>
          <div className="landing-intro">
            <h1 className="text-[clamp(2.65rem,7vw,5.1rem)] leading-[0.99] font-semibold tracking-[-0.04em] text-balance">Build your next app with TypeScript.</h1>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-emerald-50/85 sm:text-lg">Start with sign-in, a dashboard, and a working support desk. Add your own features in one codebase.</p>
            {registrationOpen && (
              <Button asChild size="lg" className="mt-7 w-fit bg-[#dcead9] text-[#133b2d] hover:bg-white">
                <Link href="/register">Create an account <ArrowRight aria-hidden="true" /></Link>
              </Button>
            )}
          </div>
          {demo && <DemoAccess />}
        </section>
        <ul aria-label="Included features" className="landing-features">
          {features.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-3.5">
              <Icon size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div><h2 className="font-semibold">{title}</h2><p className="hint mt-1 leading-relaxed">{description}</p></div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
