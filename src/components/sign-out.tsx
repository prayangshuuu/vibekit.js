"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/auth/client";
import { Button } from "./ui/button";

export function SignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className="flex items-center gap-2">
      {error && <span role="alert" className="text-sm text-destructive">Try again.</span>}
      <Button variant="outline" size="sm" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const result = await authClient.signOut();
          if (result.error) throw new Error();
          router.replace("/login");
          router.refresh();
        } catch {
          setError(true);
        } finally {
          setBusy(false);
        }
      }}>Sign out</Button>
    </div>
  );
}
