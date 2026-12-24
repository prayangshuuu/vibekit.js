"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { commandLinks } from "@/lib/workspace-links";
import { authClient } from "@/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useResource } from "./client";

const themeKey = "vibekit-theme";

export function ThemeSelect() {
  const [theme, setTheme] = useState<string>();
  useEffect(() => {
    const sync = () => setTheme(document.documentElement.dataset.theme ?? "system");
    sync();
    const changed = (event: StorageEvent) => {
      if (event.key === themeKey) {
        const theme = event.newValue === "light" || event.newValue === "dark" ? event.newValue : "system";
        document.documentElement.dataset.theme = theme;
        sync();
      }
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  return <select aria-label="Color theme" className="rounded-lg border border-line bg-surface px-2 py-1.5 text-sm" value={theme ?? "system"} onChange={(event) => {
    const choice = event.target.value;
    try { localStorage.setItem(themeKey, choice); } catch {}
    document.documentElement.dataset.theme = choice;
    setTheme(choice);
  }}>
    <option value="system">System theme</option><option value="light">Light theme</option><option value="dark">Dark theme</option>
  </select>;
}

export function NotificationBell() {
  const { data, refresh } = useResource<{ id: string }[]>("/api/v1/notifications?unread=true");
  useEffect(() => {
    window.addEventListener("vibekit:notifications", refresh);
    return () => window.removeEventListener("vibekit:notifications", refresh);
  }, [refresh]);
  const count = data?.length ?? 0;
  return <Button asChild variant="ghost" size="icon">
    <Link aria-label={count ? `Notifications, ${count} unread` : "Notifications"} href="/notifications" className="relative">
      <Bell aria-hidden="true" />{count > 0 && <span aria-hidden="true" className="absolute top-1 right-1 size-2 rounded-full bg-primary" />}
    </Link>
  </Button>;
}

export function CommandPalette({ allowed }: { allowed: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const links = commandLinks.filter((link) => allowed.includes(link.href) && link.title.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return <>
    <Button variant="ghost" className="w-fit" onClick={() => dialog.current?.showModal()}><Search aria-hidden="true" />Search <kbd className="hint">⌘ / Ctrl K</kbd></Button>
    <dialog ref={dialog} aria-label="Command palette" onClose={() => setQuery("")}
      className="panel fixed top-[16%] left-1/2 m-0 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 p-4 backdrop:bg-black/50">
      <form onSubmit={(event) => { event.preventDefault(); if (links[0]) { dialog.current?.close(); router.push(links[0].href); } }}>
        <Input placeholder="Find a page…" aria-label="Find a page" value={query} onChange={(event) => setQuery(event.target.value)} />
      </form>
      <ul className="mt-3 max-h-[52vh] overflow-y-auto">{links.map((link) => <li key={link.href}>
        <Link className="block rounded-lg px-3 py-2 text-sm hover:bg-accent" href={link.href} onClick={() => dialog.current?.close()}>{link.title}</Link>
      </li>)}</ul>
      {!links.length && <p className="hint p-3">No pages found.</p>}
    </dialog>
  </>;
}

export function StopImpersonating() {
  const [error, setError] = useState("");
  return <>
    <Button variant="outline" size="sm" onClick={async () => {
      const response = await authClient.admin.stopImpersonating();
      if (response.error) setError(response.error.message ?? "Unable to end impersonation.");
      else window.location.replace("/admin/manage");
    }}>Return to admin</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </>;
}
