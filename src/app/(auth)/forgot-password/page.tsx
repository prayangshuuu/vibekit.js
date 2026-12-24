import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export default function Page() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) notFound();
  return <AuthForm mode="forgot-password" emailEnabled />;
}
