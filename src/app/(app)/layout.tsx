import { Settings } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CaptureIdea } from "@/components/ideas/capture";
import { ActiveCommitment } from "@/components/layout/active-commitment";
import { Feedback } from "@/components/layout/feedback";
import { Nav } from "@/components/layout/nav";
import { Themed } from "@/components/layout/themed";
import { Wordmark } from "@/components/layout/wordmark";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { countWaitingIdeas } from "@/services/ideas";
import { countShipments } from "@/services/shipping";

/** Counts are a courtesy. If they can't load, the navigation still has to. */
async function RailNav() {
  const db = await getDb();
  const [ideas, shipped] = await Promise.all([countWaitingIdeas(db), countShipments(db)]).catch(() => [0, 0]);
  return <Nav placement="rail" counts={{ "/ideas": { value: ideas, label: "waiting" }, "/shipped": { value: shipped, label: "finished" } }} />;
}

/**
 * Wide screens: a rail that keeps the commitment beside whatever you're doing.
 * Small screens: the same parts as a top bar and a tab bar.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const profile = await requireOnboarded();
  return (
    <Themed>
      <a href="#main" className="sr-only z-50 rounded-full bg-action px-4 py-2 text-on-action focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <div className="flex-1 md:grid md:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)]">
        <header className="z-30 flex items-center justify-between gap-5 px-5 py-4 md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:justify-start md:overflow-y-auto md:bg-sunk md:px-3.5 md:pt-5 md:pb-3">
          <Link href="/today" aria-label="ONE, go to Today" className="md:px-2.5"><Wordmark /></Link>
          <div className="hidden md:block">
            <Suspense fallback={<div className="h-35 rounded-[14px] border border-line" />}><ActiveCommitment timezone={profile.timezone} /></Suspense>
          </div>
          <Suspense fallback={<Nav placement="rail" />}><RailNav /></Suspense>
          <div className="flex items-center gap-1 md:mt-auto md:grid md:gap-3">
            <CaptureIdea />
            <div className="hidden px-2.5 text-sm text-muted md:block"><Feedback /></div>
            <div className="flex items-center justify-between gap-2 border-line md:-mx-3.5 md:border-t md:px-3.5 md:pt-3">
              <span className="hidden min-w-0 truncate pl-2.5 text-[0.9375rem] font-medium md:block">{profile.display_name}</span>
              <Link href="/settings" className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink md:size-9 md:hover:bg-lift">
                <Settings aria-hidden strokeWidth={1.75} className="size-4.5" /><span className="sr-only">Settings</span>
              </Link>
            </div>
          </div>
        </header>
        <div className="flex min-w-0 flex-col">
          <main id="main" tabIndex={-1} className="@container mx-auto w-full max-w-6xl flex-1 px-5 pt-4 pb-16 outline-none sm:px-8 md:pt-8 md:pb-20">
            {children}
          </main>
          <footer className="flex flex-wrap gap-x-6 px-5 pb-24 text-sm text-muted sm:px-8 md:hidden">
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
