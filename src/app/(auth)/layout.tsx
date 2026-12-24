import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-5 sm:px-8">
      <header className="flex items-center border-b border-line py-5"><Brand /></header>
      <main className="py-9 sm:py-16">{children}</main>
    </div>
  );
}
