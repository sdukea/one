"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid max-w-xl justify-items-start gap-4">
      <h1 className="display text-2xl">This page didn’t load</h1>
      <p className="text-muted">Your work is saved. The problem is between this page and the database, and it is often brief.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
