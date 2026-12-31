import Link from "next/link";
import type { ReactNode } from "react";
import { CommitmentDocument } from "@/components/commitments/commitment-document";
import { Wordmark } from "@/components/line/line";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="grid grid-rows-[auto_1fr] px-5 sm:px-10 lg:px-16">
        <header className="py-6"><Link href="/" aria-label="ONE, front page"><Wordmark /></Link></header>
        <main className="grid content-center pb-24"><div className="mx-auto grid w-full max-w-md gap-8 py-6">{children}</div></main>
      </div>
      <aside aria-label="A sample commitment" className="hidden content-center justify-items-center border-l border-line bg-sunk p-12 lg:grid">
        <div className="grid w-full max-w-md gap-4">
          <CommitmentDocument
            title="Parcel tracker" reason="I check four carrier sites every morning, and I’ve started this twice already."
            definitionOfDone="It’s deployed, and has tracked three real parcels for a week." targetDate="14 March"
            milestones={["Schema and migrations", "Carrier webhooks arrive and are stored", "Retries survive a restart", "Deployed, tracking a real parcel"]}
          />
          <p className="text-sm text-muted">A sample. Yours is four short steps.</p>
        </div>
      </aside>
    </div>
  );
}
