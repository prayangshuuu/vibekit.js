import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  if (user.role !== "admin" || !user.twoFactorEnabled) notFound();
  return children;
}
