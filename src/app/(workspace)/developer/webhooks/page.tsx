import { PageHeading } from "@/components/page-heading";
import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { Webhooks } from "@/components/platform/webhook-tools";

export default async function Page() {
  const { user, session } = await requireSession();
  if (user.demoWorkspace || session.impersonatedBy) notFound();
  return <><PageHeading title="Webhooks" description="Manage endpoints and inspect delivery attempts." /><Webhooks /></>;
}
