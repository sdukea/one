"use client";

import { startTransition } from "react";
import { setTheme } from "@/actions/account";
import { Button } from "@/components/ui/button";

export function ThemeToggle({ theme }: { theme: "dark" | "light" }) {
  return (
    <div role="group" aria-label="Theme" className="flex gap-2">
      {(["dark", "light"] as const).map((t) => (
        <Button key={t} size="sm" variant={t === theme ? "primary" : "secondary"} aria-pressed={t === theme} onClick={() => startTransition(() => setTheme(t))}>
          {t === "dark" ? "Dark" : "Light"}
        </Button>
      ))}
    </div>
  );
}
