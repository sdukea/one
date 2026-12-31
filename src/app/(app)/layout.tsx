import { Settings } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CaptureIdea } from "@/components/ideas/capture";
import { Feedback } from "@/components/layout/feedback";
import { Nav } from "@/components/layout/nav";
import { Themed } from "@/components/layout/themed";
import { Wordmark } from "@/components/line/line";
import { requireOnboarded } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await requireOnboarded();
  return (
    <Themed>
      <a href="#main" className="sr-only z-50 rounded-control bg-action px-4 py-2 text-on-action focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-6 px-5 py-4 sm:px-8">
        <Link href="/today" aria-label="ONE, go to Today"><Wordmark /></Link>
        <Nav className="hidden sm:block" />
        <div className="ml-auto flex items-center gap-1">
          <CaptureIdea />
          <Link href="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-control text-muted transition-colors hover:text-ink sm:size-9">
            <Settings aria-hidden className="size-4.5" />
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-20 outline-none sm:px-8 sm:pt-12">
        {children}
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 px-5 pb-24 text-sm text-muted sm:px-8 sm:pb-8">
        <Feedback />
        <Link href="/history" className="text-link py-2">All commitments</Link>
        <Link href="/privacy" className="text-link py-2">Privacy</Link>
      </footer>
      <Nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] sm:hidden" />
    </Themed>
  );
}
