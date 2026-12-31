import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wordmark } from "@/components/line/line";
import { ButtonLink } from "@/components/ui/button";
import { formatInstant, plural } from "@/domain/dates";
import { getPublicShipment } from "@/services/shipping";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const s = await getPublicShipment((await params).slug);
  if (!s) return { title: "Not found", robots: { index: false } };
  const description = `${s.builder || "A developer"} finished ${s.title} on ${formatInstant(s.shipped_at, "UTC")}.`;
  return { title: `${s.title}, shipped`, description, openGraph: { title: `${s.title}, shipped`, description }, twitter: { card: "summary_large_image" } };
}

export default async function PublicShipmentPage({ params }: PageProps<"/s/[slug]">) {
  const s = await getPublicShipment((await params).slug);
  if (!s) notFound();
  return (
    <div className="grid min-h-dvh grid-rows-[1fr_auto]">
      <main className="grid content-between gap-16 bg-brass px-5 py-6 text-on-brass sm:px-12 sm:py-10">
        <Link href="/" aria-label="ONE, front page" className="justify-self-start"><Wordmark /></Link>
        <div className="grid gap-6">
          <p className="text-lg font-medium">{s.builder ? `${s.builder} finished this.` : "Finished."}</p>
          <h1 className="display text-hero break-words">{s.title}</h1>
          {s.description && <p className="max-w-2xl text-xl">{s.description}</p>}
          <p className="text-lg">{plural(s.milestones_total, "milestone")}, shipped {formatInstant(s.shipped_at, "UTC")}</p>
          <div className="flex flex-wrap gap-3">
            {s.deployment_url && <ButtonLink href={s.deployment_url} rel="noreferrer nofollow ugc" variant="onBrass">See it live</ButtonLink>}
            {s.repository_url && <ButtonLink href={s.repository_url} rel="noreferrer nofollow ugc" variant="onBrassQuiet">Repository</ButtonLink>}
          </div>
        </div>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-12">
        <p className="text-muted">ONE is where developers commit to a single project until it ships.</p>
        <ButtonLink href="/" variant="secondary" size="sm">What will you finish?</ButtonLink>
      </footer>
    </div>
  );
}
