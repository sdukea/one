import { cookies } from "next/headers";
import type { ReactNode } from "react";

/** Signed-in screens follow the saved theme. The marketing site is always dark, which keeps it static. */
export async function Themed({ children }: { children: ReactNode }) {
  const theme = (await cookies()).get("one_theme")?.value === "light" ? "light" : "dark";
  return (
    <div data-theme={theme} className="flex min-h-dvh flex-col bg-ground text-ink">
      {children}
    </div>
  );
}
