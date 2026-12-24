import { notFound } from "next/navigation";
import { requireSession } from "@/auth/session";
import { AdminTools } from "@/components/platform/admin-tools";
import { PageHeading } from "@/components/page-heading";
import { SectionNav } from "@/components/section-nav";

const sections = [
  { key: "settings", title: "Branding and modules" },
  { key: "people", title: "Users" },
  { key: "knowledge", title: "FAQ and knowledge" },
  { key: "prompts", title: "Gemini prompts" },
  { key: "referrals", title: "Referrals" },
] as const;

export default async function Page({ searchParams }: PageProps<"/admin/manage">) {
  const { user } = await requireSession();
  if (user.demoWorkspace) notFound();
  const params = await searchParams;
  const selected = sections.find(({ key }) => key === params.section) ?? sections[0];
  return <>
    <PageHeading title="Manage app" description="Set up your workspace, manage access, and publish content." />
    <div className="grid items-start gap-5 xl:grid-cols-[12rem_minmax(0,1fr)]">
      <SectionNav label="Administration sections" items={sections.map(({ key, title }) => ({
        title, href: `/admin/manage?section=${key}`, current: key === selected.key,
      }))} />
      <AdminTools key={selected.key} section={selected.key} />
    </div>
  </>;
}
