import { redirect } from "next/navigation";
import { currentSession } from "@/auth/session";
import { MfaGate } from "@/components/mfa-gate";

export default async function Page() {
  const session = await currentSession();
  if (!session) redirect("/login");
  if (!session.session.needsMfa) redirect("/dashboard");
  return <MfaGate />;
}
