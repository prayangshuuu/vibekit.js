import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export default function Page() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) notFound();
  return <AuthForm mode="forgot-password" turnstile={process.env.TURNSTILE_SECRET_KEY ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined} emailEnabled />;
}
