"use client";

import { ChevronDown } from "lucide-react";
import { startTransition, useState } from "react";
import { deleteIdea, editIdea, setIdeaArchived } from "@/actions/ideas";
import { Button, ButtonLink } from "@/components/ui/button";
import { ActionForm, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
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
    <li className="border-b border-line">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="group -mx-3 grid w-[calc(100%+1.5rem)] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 rounded-control px-3 py-4 text-left transition-colors duration-150 hover:bg-raised sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <span className="min-w-0">
          <span className="text-lg break-words">{idea.title}</span>
          {!open && idea.description && <span className="mt-0.5 block truncate text-muted">{idea.description}</span>}
        </span>
        <span className="order-3 text-sm text-muted sm:order-none">{idea.category !== "other" && `${IDEA_CATEGORY_LABELS[idea.category]}, `}{captured}</span>
        <ChevronDown aria-hidden className={cn("size-4.5 text-muted transition-transform duration-200 ease-settle", open && "rotate-180")} />
      </button>
      {open && (
        <div className="swap grid max-w-2xl gap-6 pt-2 pb-8">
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
