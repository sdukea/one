import { Check, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork/artwork";
import { MotionToggle } from "@/components/artwork/motion-toggle";
import { Wordmark } from "@/components/layout/wordmark";
import { ButtonLink } from "@/components/ui/button";
import { Tag } from "@/components/ui/panel";
import { activeFocus, seedOf } from "@/domain/artwork";
import { formatInstant, plural } from "@/domain/dates";
import { projectTheme } from "@/lib/project-theme";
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
  const seed = seedOf(s.started_at);
  return (
    <div className="flex min-h-dvh flex-col" {...projectTheme(seed)}>
      <header className="mx-auto w-full max-w-6xl px-5 py-5 sm:px-8"><Link href="/" aria-label="ONE, front page"><Wordmark /></Link></header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-8">
        <Artwork seed={seed} focus={1} from={activeFocus(1)} motion="sway" reactive className="h-[46vh] min-h-64 rounded-panel" />
        <div className="grid gap-5 px-2 py-8 sm:py-10">
          <div className="grid gap-1.5">
            <p className="text-lg text-muted">{s.builder ? `${s.builder} finished this.` : "Finished."}</p>
            <h1 className="display text-hero break-words">{s.title}</h1>
          </div>
          {s.description && <p className="max-w-2xl text-lg">{s.description}</p>}
          <div className="flex flex-wrap gap-1.5">
            <Tag icon={<Flag aria-hidden />}>Shipped {formatInstant(s.shipped_at, "UTC")}</Tag>
            <Tag icon={<Check aria-hidden />}>{plural(s.milestones_total, "milestone")}</Tag>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {s.deployment_url && <ButtonLink href={s.deployment_url} rel="noreferrer nofollow ugc">See it live</ButtonLink>}
            {s.repository_url && <ButtonLink href={s.repository_url} rel="noreferrer nofollow ugc" variant="secondary">Repository</ButtonLink>}
          </div>
        </div>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <p className="max-w-lg text-muted">Each milestone raised a little more of this place, and shipping brought the sun up. ONE is where developers commit to a single project until it ships.</p>
          <MotionToggle className="ml-auto" />
          <ButtonLink href="/" variant="secondary" size="sm">What will you finish?</ButtonLink>
        </div>
      </footer>
    </div>
  );
}
