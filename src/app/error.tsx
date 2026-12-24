"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="panel mx-auto my-10 max-w-md p-6 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">This page couldn’t load</h2>
      <p className="hint mt-2">Try loading it again.</p>
      <Button className="mt-5" onClick={reset}>Try again</Button>
    </section>
  );
}
