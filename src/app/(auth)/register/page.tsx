import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export default function Page() {
  if (process.env.VIBEKIT_DEMO_MODE === "true") redirect("/login");
  return <AuthForm mode="register" emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />;
}
