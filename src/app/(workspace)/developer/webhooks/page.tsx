import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { Webhooks } from "@/components/platform/webhook-tools";

export default async function Page() {
  const { user, session } = await requireSession();
  if (user.demoWorkspace || session.impersonatedBy) notFound();
  return <><div className="page-header"><h1 className="page-title">Webhooks</h1></div><Webhooks /></>;
}
