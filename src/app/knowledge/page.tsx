import { connection } from "next/server";
import { Knowledge } from "@/components/platform/knowledge";

export default async function Page({ searchParams }: PageProps<"/knowledge">) {
  await connection();
  const { q } = await searchParams;
  return <Knowledge kind="knowledge" query={typeof q === "string" ? q : undefined} />;
}
