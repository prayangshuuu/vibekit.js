import { AuthForm } from "@/components/auth-form";

export default function Page() {
  return <AuthForm mode="login" registrationClosed={process.env.VIBEKIT_DEMO_MODE === "true"} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />;
}
