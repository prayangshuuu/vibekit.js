import { AuthForm } from "@/components/auth-form";
import { AuthMessage } from "@/components/auth-message";

export default function Page() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    return <AuthMessage title="Password reset unavailable" description="Email recovery is unavailable in this workspace." href="/login" action="Back to sign in" />;
  }
  return <AuthForm mode="forgot-password" turnstile={process.env.TURNSTILE_SECRET_KEY ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined} emailEnabled />;
}
