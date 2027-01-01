import { Check, Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import { Artwork } from "@/components/artwork/artwork";
import { OTHER_SEEDS, SAMPLE } from "@/components/artwork/sample";
import { Seen } from "@/components/artwork/seen";
import { Tag } from "@/components/ui/panel";
import { activeFocus } from "@/domain/artwork";
import { cn } from "@/lib/cn";

const sheet = "rounded-[14px] border border-line bg-raised shadow-plate";

/** Four small pictures of the real product, on solid colours from the palettes. Decorative: the words under each say the same thing. */
export function FeatureCards() {
  return (
    <div className="grid gap-4 sm:gap-5 md:grid-cols-12">
      <Feature className="bg-[#ffb3d1] md:col-span-7" title="One project at a time" text="You choose a project, say why it matters and what finished looks like. It isn’t a setting you can switch off: the database refuses a second one.">
        <div className={cn(sheet, "overflow-hidden")}>
          <Artwork seed={OTHER_SEEDS[1]} focus={activeFocus(0.4)} enter motion="sway" className="h-24" />
          <div className="flex items-center justify-between gap-3 px-4 py-3"><p className="font-medium">{SAMPLE.title}</p><Tag>27 days to go</Tag></div>
        </div>
        <pre className={cn(sheet, "overflow-hidden px-4 py-3 font-mono text-[0.75rem] leading-relaxed text-muted")}>{["create unique index", "  one_active_commitment_per_user …", "  where (status = 'active');"].map((line, i) => <span key={line} className="typed block w-fit" style={{ animationDelay: `${300 + i * 500}ms` }}>{line}</span>)}</pre>
      </Feature>

      <Feature className="bg-[#ffd84d] md:col-span-5" title="Ideas wait their turn" text="Good ideas arrive when the current project gets hard. Press I, type a line, press Enter. It’s kept, and you haven’t left what you were doing.">
        <div className={cn(sheet, "grid gap-2.5 p-4 shadow-float")}>
          <p className="text-sm font-medium">What’s the idea?</p>
          <p className="rounded-control border border-line-strong px-3 py-2"><span className="typed caret inline-block" style={{ animationDelay: "250ms" }}>CLI that turns TODO comments into issues</span></p>
          <p className="text-sm text-muted">Then back to work.</p>
        </div>
        {["Link shortener with expiry", "Extension that hides unread counts"].map((idea, i) => (
          <div key={idea} style={{ animationDelay: `${1700 + i * 130}ms` }} className={cn(sheet, "nudge flex items-center gap-3 px-4 py-2.5")}><Lightbulb className="size-4 shrink-0 text-muted" /><p className="truncate">{idea}</p></div>
        ))}
      </Feature>

      <Feature className="bg-[#9fe3cd] md:col-span-5" title="Leaving takes a reason" text="Some projects should end. ONE asks why, then shows you what you wrote when you started. Stay, sleep on it, pause it or go. Nobody scores you.">
        <div className={cn(sheet, "grid gap-1 p-4")}>
          {["I’m stuck on a difficult problem", "I’ve lost interest", "I discovered a better opportunity"].map((reason, i) => (
            <p key={reason} className="flex items-center gap-3 py-1.5"><span className={cn("size-4 shrink-0 rounded-full border-[1.5px]", i === 1 ? "chosen border-[5px] border-ink" : "border-line-strong")} />{reason}</p>
          ))}
        </div>
        <div className={cn(sheet, "slide-in px-4 py-3")}><p className="text-sm text-muted">When you started, you wrote</p><p>{SAMPLE.reason}</p></div>
      </Feature>

      <Feature className="bg-[#c9b8ff] md:col-span-7" title="Shipped means finished" text="You set the milestones, and nothing ships while one is open. What you finish joins a permanent record, public only if you publish it.">
        <div className="grid grid-cols-2 gap-3">
          {[{ title: "Tide clock", seed: OTHER_SEEDS[0], n: 4 }, { title: "Invoice CLI", seed: OTHER_SEEDS[2], n: 6 }].map((p, i) => (
            <div key={p.title} className={cn(sheet, "overflow-hidden")}>
              <Artwork seed={p.seed} focus={1} enter delay={i * 350} motion="sway" className="h-32" />
              <div className="grid justify-items-start gap-2 p-3.5"><p className="font-medium">{p.title}</p><Tag icon={<Check />}>{p.n} milestones</Tag></div>
            </div>
          ))}
        </div>
      </Feature>
    </div>
  );
}

function Feature({ title, text, className, children }: { title: string; text: string; className: string; children: ReactNode }) {
  return (
    <article data-theme="light" className={cn("group grid content-between gap-8 rounded-[28px] p-5 text-ink sm:p-8", className)}>
      <Seen className="mx-auto grid w-full max-w-sm content-center gap-3 text-[0.9375rem] md:min-h-64">{children}</Seen>
      <div className="grid gap-1.5"><h3 className="display text-2xl">{title}</h3><p className="max-w-prose text-ink/80">{text}</p></div>
    </article>
  );
}
