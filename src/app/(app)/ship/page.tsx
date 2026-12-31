import { Check } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { shipCommitment } from "@/actions/commitments";
import { Artwork } from "@/components/artwork/artwork";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { activeFocus, seedOf } from "@/domain/artwork";
import { checkShippable } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { projectTheme } from "@/lib/project-theme";
import { getDb } from "@/lib/db/server";
import { getActiveCommitment } from "@/services/commitments";

export const metadata: Metadata = { title: "Ship" };

export default async function ShipPage() {
  await requireOnboarded();
  const c = await getActiveCommitment(await getDb());
  if (!c) redirect("/shipped");
  if (!checkShippable(c.status, c.milestones).eligible) redirect("/project");
  return (
    <div className="grid items-start gap-10 @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:gap-14" {...projectTheme(seedOf(c.started_at))}>
      <div>
        <PageHeader title={`Ship ${c.title}`}><p>You said it would be done when: “{c.definition_of_done}”</p><p>If that’s true, write the record.</p></PageHeader>
        <ActionForm action={shipCommitment} className="grid max-w-xl gap-6">
          <input type="hidden" name="commitmentId" value={c.id} />
          <TextArea name="accomplished" label="What did you build?" hint="For the person you’ll be in two years." rows={4} maxLength={2000} required />
          <TextArea name="learned" label="What did you learn?" optional rows={3} maxLength={2000} />
          <TextField name="deploymentUrl" label="Where is it live?" optional type="url" placeholder="https://" maxLength={500} hint="Not everything is public. Leave this empty if it isn’t." />
          <TextField name="repositoryUrl" label="Repository" optional type="url" placeholder="https://" maxLength={500} defaultValue={c.repo_full_name ? `https://github.com/${c.repo_full_name}` : ""} />
          <TextArea name="releaseNotes" label="Release notes" optional rows={4} maxLength={4000} />
          <div><SubmitButton variant="ship" size="lg" pendingLabel="Shipping">Ship it</SubmitButton></div>
        </ActionForm>
      </div>
      <aside aria-label="Finished milestones" className="hidden overflow-hidden rounded-panel border border-line bg-raised shadow-plate @4xl:block">
        <Artwork seed={seedOf(c.started_at)} focus={activeFocus(1)} motion="sway" reactive className="h-44" />
        <ul className="grid gap-3 p-6">
          {c.milestones.map((m) => <li key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 leading-snug"><Check aria-hidden className="mt-0.5 size-4 text-accent" /><span className="break-words">{m.title}</span></li>)}
        </ul>
        <p className="border-t border-line px-6 py-4 text-sm text-muted">Shipping brings the picture into full colour.</p>
      </aside>
    </div>
  );
}
