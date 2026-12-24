import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-frame">
      <header className="site-header"><Brand /></header>
      <main className="py-7 sm:py-14">{children}</main>
    </div>
  );
}
