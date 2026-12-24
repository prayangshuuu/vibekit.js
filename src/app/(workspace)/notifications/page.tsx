import { PageHeading } from "@/components/page-heading";
import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { NotificationList } from "@/components/platform/member-tools";

export default async function Page() {
  const { user, session } = await requireSession();
  if (user.demoWorkspace || session.impersonatedBy) notFound();
  return <><PageHeading title="Notifications" description="Review replies and other account activity." /><NotificationList /></>;
}
