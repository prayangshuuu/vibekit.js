import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token !== "string") {
    return <><h1 className="page-title">Reset link unavailable</h1><Link className="text-link mt-4 block" href="/forgot-password">Request a new link</Link></>;
  }
  return <AuthForm mode="reset-password" token={token} emailEnabled />;
}
