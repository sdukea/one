"use client";

import { Calendar, ChevronDown, Link as LinkIcon } from "lucide-react";
import { startTransition, useState } from "react";
import { deleteIdea, editIdea, setIdeaArchived } from "@/actions/ideas";
import { Artwork } from "@/components/artwork/artwork";
import { Button, ButtonLink } from "@/components/ui/button";
import { ActionForm, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { Tag } from "@/components/ui/panel";
import { seedOf } from "@/domain/artwork";
import { IDEA_CATEGORIES, IDEA_CATEGORY_LABELS } from "@/domain/commitment";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/cn";
import type { Idea } from "@/services/ideas";

export function IdeaItem({ idea, captured, hasActive }: { idea: Idea; captured: string; hasActive: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const archived = idea.archived_at !== null;

  const run = (action: () => Promise<ActionState>) =>
    startTransition(async () => {
      const state = await action();
      setError(state.status === "error" ? (state.message ?? "") : "");
    });

  return (
    <li className={cn("group overflow-hidden rounded-panel border border-line bg-raised shadow-plate transition-[border-color,translate] duration-200 ease-settle hover:border-line-strong", !open && "hover:-translate-y-0.5", open && "col-span-full")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("grid w-full grid-rows-[auto_1fr] rounded-panel text-left -outline-offset-2", !open && "h-full")}>
        {/* An idea is a few pale pixels. It only gets a real picture by becoming the one. */}
        <Artwork seed={seedOf(idea.id)} focus={0} motion="hover" className="h-20" />
        <span className="grid content-between gap-4 p-4 sm:p-5">
          <span className="min-w-0">
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0 leading-snug font-medium break-words">{idea.title}</span>
              <ChevronDown aria-hidden className={cn("mt-0.5 size-4.5 shrink-0 text-muted transition-transform duration-200 ease-settle", open && "rotate-180")} />
            </span>
            {!open && idea.description && <span className="mt-1 line-clamp-2 text-sm text-muted">{idea.description}</span>}
          </span>
          <span className="flex flex-wrap gap-1.5">
            {idea.category !== "other" && <Tag>{IDEA_CATEGORY_LABELS[idea.category]}</Tag>}
            <Tag icon={<Calendar aria-hidden />}>{captured}</Tag>
            {idea.links.length > 0 && <Tag icon={<LinkIcon aria-hidden />}>{idea.links.length}</Tag>}
          </span>
        </span>
      </button>
      {open && (
        <div className="swap grid max-w-2xl gap-6 px-4 pt-1 pb-6 sm:px-5">
          <ActionForm action={editIdea} className="grid gap-4">
            <input type="hidden" name="id" value={idea.id} />
            <TextField name="title" label="Idea" defaultValue={idea.title} maxLength={120} required />
            <TextArea name="description" label="Description" optional rows={2} defaultValue={idea.description} maxLength={1000} />
            <SelectField name="category" label="Category" defaultValue={idea.category}>
              {IDEA_CATEGORIES.map((c) => <option key={c} value={c}>{IDEA_CATEGORY_LABELS[c]}</option>)}
            </SelectField>
            <TextArea name="links" label="Links" optional hint="One per line, up to five." rows={2} defaultValue={idea.links.join("\n")} />
            <TextArea name="notes" label="Notes" optional rows={3} defaultValue={idea.notes} maxLength={4000} />
            <div><SubmitButton size="sm" pendingLabel="Saving">Save changes</SubmitButton></div>
          </ActionForm>
          {idea.links.length > 0 && (
            <ul className="grid gap-1 text-sm">{idea.links.map((l) => <li key={l}><a href={l} target="_blank" rel="noreferrer" className="text-link break-all">{l}</a></li>)}</ul>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
            {!archived && <ButtonLink href={hasActive ? `/leave?idea=${idea.id}` : `/commit?idea=${idea.id}`} size="sm" variant={hasActive ? "secondary" : "primary"} className="mr-auto">{hasActive ? "Start this instead of my current project" : "Commit to this"}</ButtonLink>}
            <Button variant="quiet" size="sm" onClick={() => run(() => setIdeaArchived(idea.id, !archived))}>{archived ? "Move back to ideas" : "Archive"}</Button>
            {confirming ? (
              <>
                <Button variant="danger" size="sm" onClick={() => run(() => deleteIdea(idea.id))}>Delete for good</Button>
                <Button variant="quiet" size="sm" onClick={() => setConfirming(false)}>Keep it</Button>
              </>
            ) : <Button variant="quiet" size="sm" onClick={() => setConfirming(true)}>Delete</Button>}
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </div>
      )}
    </li>
  );
}
