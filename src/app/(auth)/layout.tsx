import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/line/line";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-6xl grid-rows-[auto_1fr] px-5 sm:px-8">
      <header className="py-5"><Link href="/" aria-label="ONE, front page"><Wordmark /></Link></header>
      <main className="grid grid-cols-[auto_minmax(0,1fr)] content-center gap-x-6 pb-24 sm:gap-x-12">
        <span aria-hidden className="w-2.5 rounded-[2px] border border-line-strong" />
        <div className="grid max-w-md gap-8 py-6">{children}</div>
      </main>
    </div>
  );
}
