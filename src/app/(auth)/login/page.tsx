import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";
import { connection } from "next/server";
import { quickDemoEnabled } from "@/auth/demo-config";
import { AuthForm } from "@/components/auth-form";
import { DemoAccess } from "@/components/demo-access";

export default async function Page() {
  await connection();
  const demo = quickDemoEnabled();
  const registrationClosed = process.env.VIBEKIT_DEMO_MODE === "true" || !(await getSettings(getDb())).flags.registrations;
  const enabled = process.env.VIBEKIT_DEMO_MODE !== "true";
  const providers: ("github" | "google")[] = [];
  if (enabled && process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) providers.push("github");
  if (enabled && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) providers.push("google");
  const turnstile = enabled && process.env.TURNSTILE_SECRET_KEY ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined;
  return (
    <div className={demo ? "auth-split" : "mx-auto max-w-md"}>
      {demo && <DemoAccess />}
      <AuthForm mode="login" providers={providers} turnstile={turnstile} passkeys={enabled} registrationClosed={registrationClosed} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />
    </div>
  );
}
