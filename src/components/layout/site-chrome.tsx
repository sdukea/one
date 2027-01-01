import Link from "next/link";
import { Artwork } from "@/components/artwork/artwork";
import { MotionToggle } from "@/components/artwork/motion-toggle";
import { FOOTER_SEED } from "@/components/artwork/sample";
import { ButtonLink } from "@/components/ui/button";
import { paletteOf } from "@/domain/artwork";
import { TuckAway } from "./tuck-away";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <TuckAway className="pointer-events-none sticky top-0 z-30 h-19 px-3 pt-3 sm:px-8">
      <div className="mx-auto pointer-events-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 rounded-full border border-line bg-ground pr-2.5 pl-6 shadow-plate">
        <Link href="/" aria-label="ONE, front page"><Wordmark /></Link>
        <nav aria-label="Site" className="flex items-center gap-1">
          <ButtonLink href="/#how" variant="quiet" size="sm" className="max-md:hidden">How it works</ButtonLink>
          <ButtonLink href="/#questions" variant="quiet" size="sm" className="max-md:hidden">Questions</ButtonLink>
          <ButtonLink href="/login" prefetch={false} variant="quiet" size="sm">Log in</ButtonLink>
          <ButtonLink href="/signup" prefetch={false} size="sm">Sign up</ButtonLink>
        </nav>
      </div>
    </TuckAway>
  );
}

const COLUMNS = [
  { title: "Product", links: [{ href: "/#how", label: "How it works" }, { href: "/#picture", label: "How it grows" }, { href: "/#questions", label: "Questions" }] },
  { title: "Your account", links: [{ href: "/signup", label: "Sign up" }, { href: "/login", label: "Log in" }] },
  { title: "Open", links: [{ href: "/privacy", label: "Privacy" }, { href: "https://github.com/sdukea/one", label: "Source code" }] },
];

export function SiteFooter() {
  return (
    <footer data-theme="light" className="relative text-ink" style={{ background: paletteOf(FOOTER_SEED).sky[0] }}>
      <div className="mx-auto grid w-full max-w-6xl gap-x-8 gap-y-10 px-5 pt-14 pb-4 max-sm:grid-cols-2 sm:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] sm:px-8 sm:pt-16">
        <div className="grid content-start gap-3 max-sm:col-span-2">
          <Wordmark className="text-xl" />
          <p className="max-w-60 text-muted">For people who build software and would like to finish some.</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="grid content-start gap-2.5">
            <h2 className="font-semibold">{c.title}</h2>
            <ul className="grid gap-1">
              {c.links.map((l) => <li key={l.href}><Link href={l.href} prefetch={false} className="inline-block py-1 text-muted underline-offset-4 transition-[color,translate] duration-200 ease-settle hover:translate-x-1 hover:text-ink hover:underline">{l.label}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="relative">
        <Artwork seed={FOOTER_SEED} focus={1} motion="flow" reactive scrub className="h-80 sm:h-[72vh] sm:max-h-190" />
        <MotionToggle className="absolute! right-5 bottom-5 sm:right-8" />
      </div>
    </footer>
  );
}
