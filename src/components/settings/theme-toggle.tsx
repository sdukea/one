"use client";

import { Moon, Sun } from "lucide-react";
import { startTransition, useOptimistic } from "react";
import { setTheme } from "@/actions/account";
import { cn } from "@/lib/cn";

const OPTIONS = [{ value: "dark", label: "Dark", icon: Moon }, { value: "light", label: "Light", icon: Sun }] as const;

export function ThemeToggle({ theme }: { theme: "dark" | "light" }) {
  const [current, choose] = useOptimistic(theme);
  return (
    <div role="group" aria-label="Theme" className="inline-flex gap-1 justify-self-start rounded-[10px] border border-line bg-sunk p-1">
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value} type="button" aria-pressed={value === current}
          onClick={() => startTransition(async () => { choose(value); await setTheme(value); })}
          className={cn("flex h-9 items-center gap-2 rounded-control px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-150", value === current ? "bg-lift text-ink shadow-key" : "text-muted hover:text-ink")}
        >
          <Icon aria-hidden className="size-4" />{label}
        </button>
      ))}
    </div>
  );
}
