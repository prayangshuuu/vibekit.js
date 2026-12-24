import { AuthForm } from "@/components/auth-form";
import { AuthMessage } from "@/components/auth-message";

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) {
    return <AuthMessage title="Reset link unavailable" description="Request a new link to reset your password." href="/forgot-password" action="Request a new link" />;
  }
  return <AuthForm mode="reset-password" token={token} emailEnabled />;
}
