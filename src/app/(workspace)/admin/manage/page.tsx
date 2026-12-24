import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { AdminTools } from "@/components/platform/admin-tools";

export default async function Page() {
  const { user } = await requireSession();
  if (user.demoWorkspace) notFound();
  return <><div className="page-header"><h1 className="page-title">Manage app</h1></div><AdminTools /></>;
}
