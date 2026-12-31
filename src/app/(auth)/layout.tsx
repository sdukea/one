import Link from "next/link";
import type { ReactNode } from "react";
import { Artwork } from "@/components/artwork/artwork";
import { MotionToggle } from "@/components/artwork/motion-toggle";
import { SAMPLE } from "@/components/artwork/sample";
import { CommitmentDocument } from "@/components/commitments/commitment-document";
import { Wordmark } from "@/components/layout/wordmark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="grid grid-rows-[auto_1fr] px-5 sm:px-10">
        <header className="py-6"><Link href="/" aria-label="ONE, front page"><Wordmark /></Link></header>
        <main className="grid content-center pb-24"><div className="mx-auto grid w-full max-w-sm gap-7 py-6">{children}</div></main>
      </div>
      <aside aria-label="A sample commitment" className="relative isolate m-3 hidden content-center justify-items-center overflow-hidden rounded-panel p-10 lg:grid">
        <Artwork seed={SAMPLE.seed} focus={1} from={0} cell={3} motion="sway" reactive className="absolute! inset-0 -z-10" />
        <CommitmentDocument title={SAMPLE.title} reason={SAMPLE.reason} definitionOfDone={SAMPLE.definitionOfDone} targetDate={SAMPLE.targetDate} milestones={[...SAMPLE.milestones]} className="w-full max-w-md shadow-float" />
        <MotionToggle className="absolute! right-5 bottom-5" />
      </aside>
    </div>
  );
}
