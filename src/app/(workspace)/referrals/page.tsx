import { PageHeading } from "@/components/page-heading";
import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { Referrals } from "@/components/platform/member-tools";
import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";

export default async function Page() {
  const { user, session } = await requireSession();
  if (user.demoWorkspace || session.impersonatedBy || !(await getSettings(getDb())).flags.referrals) notFound();
  return <><PageHeading title="Referrals" description="Share your link and track signups and rewards." /><Referrals /></>;
}
