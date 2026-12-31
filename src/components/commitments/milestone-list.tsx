"use client";

import { ArrowDown, ArrowUp, Check, Pencil } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { startTransition, useOptimistic, useState } from "react";
import { addMilestone, removeMilestone, renameMilestone, reorderMilestones, toggleMilestone } from "@/actions/commitments";
import { Button } from "@/components/ui/button";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { getProgress, moveItem, type MilestoneLike } from "@/domain/progress";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/cn";

type Change = { type: "toggle"; id: string; done: boolean } | { type: "order"; ids: string[] };

function apply(items: MilestoneLike[], change: Change): MilestoneLike[] {
  if (change.type === "toggle") {
    return items.map((m) => (m.id === change.id ? { ...m, completed_at: change.done ? new Date().toISOString() : null } : m));
  }
  return change.ids.flatMap((id, position) => {
    const found = items.find((m) => m.id === id);
    return found ? [{ ...found, position }] : [];
  });
}

/** The Line, made interactive. Shows the result at once and rolls back if the server refuses. */
export function MilestoneList({ commitmentId, milestones, editable = false }: { commitmentId: string; milestones: MilestoneLike[]; editable?: boolean }) {
  const [items, update] = useOptimistic(milestones, apply);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { done, total, current } = getProgress(items);

  function run(change: Change | null, action: () => Promise<ActionState>) {
    startTransition(async () => {
      if (change) update(change);
      const state = await action();
      setError(state.status === "error" ? (state.message ?? "") : "");
    });
  }

  const move = (from: number, to: number) => {
    const ids = moveItem(items, from, to).map((m) => m.id);
    run({ type: "order", ids }, () => reorderMilestones(commitmentId, ids));
  };

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
      <div className="grid gap-4">
        <p className="text-lg font-semibold" aria-live="polite">{done} of {total} {total === 1 ? "milestone" : "milestones"} done</p>
        <ol className="grid" aria-label="Milestones">
          {items.map((m, i) => {
            const isDone = m.completed_at !== null;
            const isCurrent = m.id === current?.id;
            return (
              <motion.li key={m.id} layout="position" aria-current={isCurrent ? "step" : undefined} className="group grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5">
                <button
                  type="button"
                  aria-pressed={isDone}
                  aria-label={isDone ? `Reopen “${m.title}”` : `Complete “${m.title}”`}
                  onClick={() => run({ type: "toggle", id: m.id, done: !isDone }, () => toggleMilestone(m.id, !isDone))}
                  className={cn(
                    "relative mb-1 grid min-h-12 w-9 place-items-center overflow-hidden rounded-[4px] border transition-[background-color,border-color,scale] duration-150 active:scale-95",
                    isDone ? "border-brass text-on-brass" : isCurrent ? "border-2 border-ink bg-lift text-ink" : "border-line-strong text-muted hover:border-ink hover:bg-raised",
                  )}
                >
                  <motion.span aria-hidden className="absolute inset-0 origin-bottom bg-brass" initial={false} animate={{ scaleY: isDone ? 1 : 0 }} />
                  <motion.span aria-hidden className="relative" initial={false} animate={{ scale: isDone ? [0.4, 1.25, 1] : 1 }}>
                    <Check strokeWidth={2.75} className={cn("size-4", !isDone && "opacity-0 transition-opacity group-hover:opacity-50 group-focus-within:opacity-50")} />
                  </motion.span>
                </button>
                {editing === m.id ? (
                  <ActionForm action={renameMilestone} onSuccess={() => setEditing(null)} className="grid gap-2 pb-4">
                    <input type="hidden" name="id" value={m.id} />
                    <TextField name="title" label="Milestone" defaultValue={m.title} maxLength={140} autoFocus required />
                    <div className="flex flex-wrap gap-2">
                      <SubmitButton size="sm">Save</SubmitButton>
                      <Button size="sm" variant="quiet" onClick={() => setEditing(null)}>Cancel</Button>
                      <Button size="sm" variant="danger" className="ml-auto" onClick={() => { setEditing(null); run(null, () => removeMilestone(m.id)); }}>Remove</Button>
                    </div>
                  </ActionForm>
                ) : (
                  <div className="flex min-w-0 items-start gap-2 pt-2.5 pb-3">
                    <span className={cn("min-w-0 flex-1 leading-snug break-words", isDone ? "text-brass-ink" : isCurrent ? "font-semibold" : "text-muted")}>{m.title}</span>
                    {editable && (
                      <span className="-mt-1.5 flex shrink-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100 pointer-fine:opacity-70">
                        <Button variant="quiet" size="icon" disabled={i === 0} aria-label={`Move “${m.title}” up`} onClick={() => move(i, i - 1)}><ArrowUp aria-hidden /></Button>
                        <Button variant="quiet" size="icon" disabled={i === items.length - 1} aria-label={`Move “${m.title}” down`} onClick={() => move(i, i + 1)}><ArrowDown aria-hidden /></Button>
                        <Button variant="quiet" size="icon" aria-label={`Edit “${m.title}”`} onClick={() => setEditing(m.id)}><Pencil aria-hidden /></Button>
                      </span>
                    )}
                  </div>
                )}
              </motion.li>
            );
          })}
        </ol>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {editable && items.length < 30 && (
          <ActionForm action={addMilestone} resetOnSuccess className="grid gap-2">
            <input type="hidden" name="commitmentId" value={commitmentId} />
            <div className="flex items-end gap-2">
              <TextField name="title" label="Add a milestone" maxLength={140} autoComplete="off" required className="flex-1" />
              <SubmitButton variant="secondary" className="h-[2.875rem]">Add</SubmitButton>
            </div>
          </ActionForm>
        )}
      </div>
    </MotionConfig>
  );
}
