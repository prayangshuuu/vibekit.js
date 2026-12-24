import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { Referrals } from "@/components/platform/member-tools";
import { getDb } from "@/db/client";
import { getSettings } from "@/modules/platform/settings";

export default async function Page() {
  const { user, session } = await requireSession();
  if (user.demoWorkspace || session.impersonatedBy || !(await getSettings(getDb())).flags.referrals) notFound();
  return <><div className="page-header"><h1 className="page-title">Referrals</h1></div><Referrals /></>;
}
