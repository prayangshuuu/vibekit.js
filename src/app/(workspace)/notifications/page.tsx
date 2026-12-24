import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { NotificationList } from "@/components/platform/member-tools";

export default async function Page() {
  const { user, session } = await requireSession();
  if (user.demoWorkspace || session.impersonatedBy) notFound();
  return <><div className="page-header"><h1 className="page-title">Notifications</h1></div><NotificationList /></>;
}
