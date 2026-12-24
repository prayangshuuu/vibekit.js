import Link from "next/link";
import { ArrowRight, KeyRound, LifeBuoy, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

const features = [
  { icon: KeyRound, title: "Accounts", description: "Sign in with email and secure your account with an authenticator app." },
  { icon: LifeBuoy, title: "Support", description: "Open a support ticket and follow the conversation from your dashboard." },
  { icon: ShieldCheck, title: "Admin", description: "Manage the support queue and review changes in the audit log." },
];

export default function Home() {
  const demo = process.env.VIBEKIT_DEMO_MODE === "true";
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-6">
      <header className="flex items-center justify-between border-b border-emerald-950/10 py-5">
        <Brand />
        <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
      </header>
      <section className="relative isolate my-10 overflow-hidden rounded-2xl bg-[#122b25] px-7 py-16 text-white sm:px-14 sm:py-24">
        <div aria-hidden="true" className="absolute -top-36 -right-24 -z-10 size-[38rem] rounded-full border border-white/10 bg-[radial-gradient(circle_at_center,#245d4c,transparent_65%)] shadow-[inset_0_0_0_80px_#ffffff08,inset_0_0_0_160px_#ffffff08]" />
        <h1 className="max-w-2xl text-5xl font-semibold leading-[1.03] tracking-[-0.045em] sm:text-7xl">Build your next app with TypeScript.</h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-emerald-50/80">Start with sign-in, a dashboard, and a working support desk. Add your own features in one codebase.</p>
        <Button asChild size="lg" className="mt-8 bg-emerald-200 text-emerald-950 hover:bg-emerald-100">
          <Link href={demo ? "/login" : "/register"}>{demo ? "Open the demo" : "Create an account"} <ArrowRight aria-hidden="true" /></Link>
        </Button>
      </section>
      <section aria-label="Included features" className="grid gap-4 pb-10 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, description }) => (
          <article key={title} className="panel p-6">
            <Icon className="mb-4 text-primary" aria-hidden="true" />
            <h2 className="font-semibold">{title}</h2>
            <p className="hint mt-2 leading-relaxed">{description}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
