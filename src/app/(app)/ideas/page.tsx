import type { Metadata } from "next";
import Link from "next/link";
import { captureIdea } from "@/actions/ideas";
import { IdeaItem } from "@/components/ideas/idea-item";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { IDEA_CATEGORIES, IDEA_CATEGORY_LABELS, type IdeaCategory } from "@/domain/commitment";
import { relativeDay } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { getActiveCommitment } from "@/services/commitments";
import { listIdeas } from "@/services/ideas";

export const metadata: Metadata = { title: "Ideas" };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function IdeasPage({ searchParams }: PageProps<"/ideas">) {
  const [profile, db, params] = await Promise.all([requireOnboarded(), getDb(), searchParams]);
  const q = first(params.q).trim();
  const archived = params.archived === "1";
  const category = IDEA_CATEGORIES.find((c) => c === first(params.category)) as IdeaCategory | undefined;
  const [ideas, active] = await Promise.all([listIdeas(db, { q, category, archived }), getActiveCommitment(db)]);
  const filtered = Boolean(q || category);

  return (
    <div>
      <PageHeader title={archived ? "Archived ideas" : "Ideas"}>
        {archived ? "Out of the way, but not gone." : "Write it down so you can stop thinking about it. Nothing here needs doing."}
      </PageHeader>

      {!archived && (
        <ActionForm action={captureIdea} resetOnSuccess className="mb-10 grid gap-2 rounded-panel border border-line bg-raised p-5 shadow-plate sm:p-6">
          <div className="flex items-end gap-2">
            <TextField name="title" label="New idea" maxLength={120} autoComplete="off" required className="flex-1" />
            <SubmitButton className="h-11.5" pendingLabel="Saving">Save idea</SubmitButton>
          </div>
        </ActionForm>
      )}

      <form role="search" className="flex flex-wrap items-center gap-2">
        {archived && <input type="hidden" name="archived" value="1" />}
        <input type="search" name="q" defaultValue={q} aria-label="Search ideas" placeholder="Search" maxLength={80} className="control h-9 w-auto min-w-40 flex-1 rounded-full px-4 py-1 text-[0.9375rem]" />
        <select name="category" defaultValue={category ?? ""} aria-label="Category" className="control control-select h-9 w-auto rounded-full py-1 pl-4 text-[0.9375rem]">
          <option value="">All categories</option>
          {IDEA_CATEGORIES.map((c) => <option key={c} value={c}>{IDEA_CATEGORY_LABELS[c]}</option>)}
        </select>
        <Button type="submit" variant="secondary" size="sm">Search</Button>
        <Link href={archived ? "/ideas" : "/ideas?archived=1"} className="text-link px-2 py-2 text-sm text-muted">{archived ? "Back to ideas" : "Archived"}</Link>
      </form>

      {ideas.length === 0 ? (
        <p className="mt-10 max-w-lg text-muted">
          {filtered ? <>Nothing matches. <Link href="/ideas" className="text-link">Clear the search</Link></> : archived ? "Nothing archived." : "No ideas waiting. When one interrupts you, press I on any page, type it, and carry on."}
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">{ideas.map((i) => <IdeaItem key={i.id} idea={i} captured={relativeDay(i.created_at, profile.timezone)} hasActive={active !== null} />)}</ul>
      )}
    </div>
  );
}
