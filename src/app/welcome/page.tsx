import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signOut } from "@/actions/auth";
import { CommitmentFlow } from "@/components/commitments/commitment-flow";
import { Themed } from "@/components/layout/themed";
import { Wordmark } from "@/components/layout/wordmark";
import { calendarDate } from "@/domain/dates";
import { getProfile } from "@/lib/auth/session";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Make your commitment" };

export default async function WelcomePage() {
  const profile = await getProfile();
  if (profile.onboarded_at) redirect("/today");
  const project = (await cookies()).get("one_project")?.value;
  return (
    <Themed>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Wordmark />
        <form action={signOut}><button className="text-link py-2 text-sm text-muted">Log out</button></form>
      </header>
      <main className="mx-auto w-full max-w-6xl px-5 pt-8 pb-24 sm:px-8 sm:pt-16">
        <CommitmentFlow
          id={randomUUID()}
          today={calendarDate(new Date(), profile.timezone)}
          onboarding={{ name: profile.display_name }}
          defaults={{ title: project?.slice(0, 80) }}
          canSuggest={features.suggestions()}
        />
      </main>
    </Themed>
  );
}
