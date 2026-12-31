import { Settings } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CaptureIdea } from "@/components/ideas/capture";
import { ActiveCommitment } from "@/components/layout/active-commitment";
import { Feedback } from "@/components/layout/feedback";
import { Nav } from "@/components/layout/nav";
import { Themed } from "@/components/layout/themed";
import { Wordmark } from "@/components/line/line";
import { requireOnboarded } from "@/lib/auth/session";

/**
 * Wide screens: a rail that keeps the commitment beside whatever you're doing.
 * Small screens: the same parts as a top bar and a tab bar.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const profile = await requireOnboarded();
  return (
    <Themed>
      <a href="#main" className="sr-only z-50 rounded-control bg-action px-4 py-2 text-on-action focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <div className="flex-1 md:grid md:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
        <header className="z-30 flex items-center justify-between gap-6 border-line px-5 py-4 md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:justify-start md:overflow-y-auto md:border-r md:bg-sunk md:px-4 md:py-6">
          <Link href="/today" aria-label="ONE, go to Today" className="md:px-2"><Wordmark /></Link>
          <div className="hidden md:block">
            <Suspense fallback={<div className="h-28" />}><ActiveCommitment timezone={profile.timezone} /></Suspense>
          </div>
          <Nav placement="rail" />
          <div className="flex items-center gap-1 md:mt-auto md:grid md:gap-2">
            <CaptureIdea />
            <Link href="/settings" className="flex size-11 items-center justify-center gap-3 rounded-control text-muted transition-colors hover:text-ink md:h-10 md:w-auto md:justify-start md:px-3.5 md:hover:bg-raised">
              <Settings aria-hidden strokeWidth={1.75} className="size-4.5" /><span className="sr-only md:not-sr-only">Settings</span>
            </Link>
          </div>
        </header>
        <div className="flex min-w-0 flex-col">
          <main id="main" tabIndex={-1} className="@container mx-auto w-full max-w-6xl flex-1 px-5 pt-5 pb-20 outline-none sm:px-8 md:pt-12 lg:px-12">
            {children}
          </main>
          <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 px-5 pb-24 text-sm text-muted sm:px-8 md:pb-8 lg:px-12">
            <Feedback />
            <Link href="/history" className="text-link py-2">All commitments</Link>
            <Link href="/privacy" className="text-link py-2">Privacy</Link>
          </footer>
        </div>
      </div>
      <Nav placement="bar" />
    </Themed>
  );
}
