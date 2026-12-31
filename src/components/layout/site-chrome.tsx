import Link from "next/link";
import { Wordmark } from "@/components/line/line";
import { ButtonLink } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 bg-ground/92 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
      <Link href="/" aria-label="ONE, front page"><Wordmark /></Link>
      <nav aria-label="Account" className="flex items-center gap-1">
        <ButtonLink href="/login" prefetch={false} variant="quiet" size="sm">Log in</ButtonLink>
        <ButtonLink href="/signup" prefetch={false} variant="secondary" size="sm">Sign up</ButtonLink>
      </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-10 text-sm text-muted sm:px-8">
      <p className="mr-auto">ONE. For people who build software and would like to finish some.</p>
      <Link href="/privacy" className="text-link py-1">Privacy</Link>
      <a href="https://github.com/sdukea/one" className="text-link py-1">Source</a>
    </footer>
  );
}
