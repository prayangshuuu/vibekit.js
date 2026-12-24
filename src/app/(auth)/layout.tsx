import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-12">
      <Brand />
      <div className="panel px-6 py-8 sm:px-8">{children}</div>
    </main>
  );
}
