import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export default async function Page() {
  await connection();
  if (process.env.VIBEKIT_DEMO_MODE === "true" || !(await getSettings(getDb())).flags.registrations) redirect("/login");
  return <AuthForm mode="register" turnstile={process.env.TURNSTILE_SECRET_KEY ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />;
}
