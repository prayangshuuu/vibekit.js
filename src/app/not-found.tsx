import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="site-frame">
      <header className="site-header"><Brand /></header>
      <main className="mx-auto max-w-lg py-14 sm:py-20">
        <h1 className="page-title">Page not found</h1>
        <p className="hint mt-2">Check the address, or return to the homepage.</p>
        <Button asChild className="mt-5"><Link href="/">Go home</Link></Button>
      </main>
    </div>
  );
}
