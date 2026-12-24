import { canAdminister } from "@/modules/tickets/service";
import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  if (!canAdminister(user)) notFound();
  return children;
}
