"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type ReactNode, type SubmitEvent } from "react";
import { onboardWithCommitment, onboardWithoutCommitment, startCommitment } from "@/actions/commitments";
import { draftMilestones } from "@/actions/suggest";
import { CommitmentDocument, type DocumentParts } from "./commitment-document";
import { Button } from "@/components/ui/button";
import { ActionForm, FormMessage, SubmitButton, TextArea, TextField, useFormState } from "@/components/ui/form";
import { TimezoneInput } from "@/components/ui/timezone-input";
import { addDays, formatDay } from "@/domain/dates";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/cn";

const STEPS = [
  { key: "what", label: "The project", fields: ["displayName", "title", "description"] },
  { key: "why", label: "Your reason", fields: ["reason", "problem"] },
  { key: "done", label: "The finish line", fields: ["definitionOfDone", "targetDate"] },
  { key: "path", label: "The path", fields: ["milestones", "nextStep"] },
] as const;

const PRESETS = [{ label: "2 weeks", days: 14 }, { label: "1 month", days: 30 }, { label: "3 months", days: 90 }];

interface Props {
  /** Generated on the server at render. Makes submitting twice create one project. */
  id: string;
  today: string;
  onboarding?: { name: string };
  defaults?: { title?: string; description?: string };
  ideaId?: string;
  canSuggest: boolean;
}

export function CommitmentFlow({ id, today, onboarding, defaults, ideaId, canSuggest }: Props) {
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<{ key: number; value: string }[]>([0, 1, 2].map((key) => ({ key, value: "" })));
  const [draft, setDraft] = useState<DocumentParts>({ title: defaults?.title });
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    if (!moved.current) return;
    const section = root.current?.querySelector(`[data-step="${step}"]`);
    (section?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? section?.querySelector<HTMLElement>("input:not([type=hidden]), textarea"))?.focus();
  }, [step]);

  function go(to: number) {
    moved.current = true;
    setStep(to);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    const section = event.currentTarget.querySelector(`[data-step="${step}"]`);
    const fields = section?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea") ?? [];
    for (const field of fields) {
      if (!field.reportValidity()) return event.preventDefault();
    }
    if (last) return;
    event.preventDefault();
    go(step + 1);
  }

  /** Mirrors the form into the document beside it. The form stays the source of truth. */
  function readDraft(form: HTMLFormElement) {
    const value = (name: string) => String(new FormData(form).get(name) ?? "");
    const date = value("targetDate");
    setDraft({
      title: value("title"), reason: value("reason"), definitionOfDone: value("definitionOfDone"),
      targetDate: /^\d{4}-\d{2}-\d{2}$/.test(date) ? formatDay(date) : "",
    });
  }

  function handleFailure(state: ActionState) {
    const at = STEPS.findIndex((s) => s.fields.some((f) => state.fieldErrors?.[f]));
    if (at >= 0) go(at);
  }

  return (
    <div ref={root} className="@container">
      <div className="grid gap-10 @2xl:grid-cols-[9.5rem_minmax(0,1fr)] @2xl:gap-12 @5xl:grid-cols-[9.5rem_minmax(0,1fr)_21rem]">
      <ol aria-label="Steps" className="flex gap-2 @2xl:grid @2xl:content-start @2xl:gap-0">
        {STEPS.map((s, i) => (
          <li key={s.key} aria-current={i === step ? "step" : undefined} className="flex-1 @2xl:grid @2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:gap-4">
            <span aria-hidden className={cn("block h-1.5 w-full rounded-full transition-colors duration-300 @2xl:mb-1.5 @2xl:h-9 @2xl:w-1.5", i <= step ? "bg-ink" : "bg-line")} />
            <span className={cn("hidden @2xl:block @2xl:pt-1.5 @2xl:text-[0.9375rem]", i === step ? "font-medium" : "text-muted")}>{s.label}</span>
          </li>
        ))}
      </ol>

      <div className="max-w-xl">
        <ActionForm
          action={onboarding ? onboardWithCommitment : startCommitment}
          onInput={(e) => readDraft(e.currentTarget)}
          onSubmit={(e) => { readDraft(e.currentTarget); handleSubmit(e); }}
          onFailure={handleFailure}
          noValidate
          quiet
          className="grid gap-8"
        >
          <input type="hidden" name="id" value={id} />
          {ideaId && <input type="hidden" name="ideaId" value={ideaId} />}
          {onboarding && <TimezoneInput />}

          <Step index={0} step={step} title={onboarding ? "What are you going to finish?" : "What’s the one?"}>
            {onboarding && (
              <TextField name="displayName" label="What should we call you?" defaultValue={onboarding.name} autoComplete="nickname" maxLength={60} required />
            )}
            <TextField name="title" label="Project name" hint={onboarding ? "Pick the unfinished one you’d be proudest to have done." : undefined} defaultValue={defaults?.title} autoComplete="off" maxLength={80} required />
            <TextArea name="description" label="What is it, in a sentence?" optional rows={2} defaultValue={defaults?.description?.slice(0, 500)} maxLength={500} />
          </Step>

          <Step index={1} step={step} title="Why this one?">
            <TextArea name="reason" label="Why do you want to finish it?" hint="You’ll see this again on the day you feel like quitting. It can’t be edited later." rows={4} maxLength={500} required />
            <TextArea name="problem" label="What problem does it solve?" optional rows={2} maxLength={500} />
          </Step>

          <Step index={2} step={step} title="What does finished look like?">
            <TextArea
              name="definitionOfDone" label="It’s done when…" rows={4} maxLength={1000} required
              hint="Make it something you could check. “Deployed, and three friends have used it” works. “Polished” doesn’t."
            />
            <TargetDate today={today} onPick={(date) => setDraft((d) => ({ ...d, targetDate: formatDay(date) }))} />
          </Step>

          <Step index={3} step={step} title="How will you get there?">
            <Milestones rows={rows} setRows={setRows} canSuggest={canSuggest} root={root} />
            <TextField name="nextStep" label="What’s the very next thing you’ll do?" hint="Small enough to do in one sitting. Leave it empty to start with the first milestone." optional maxLength={200} autoComplete="off" />
          </Step>

          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {last ? (
                <SubmitButton size="lg" pendingLabel="Committing">Make this my commitment</SubmitButton>
              ) : (
                <Button type="submit" size="lg">Continue</Button>
              )}
              {step > 0 && <Button variant="quiet" size="lg" onClick={() => go(step - 1)}>Back</Button>}
            </div>
            <FormMessage />
          </div>
        </ActionForm>
        {onboarding && step === 0 && <SkipForNow root={root} />}
      </div>

        <aside aria-label="Your commitment so far" className="hidden @5xl:block">
          <CommitmentDocument {...draft} milestones={rows.map((r) => r.value).filter((v) => v.trim())} className="sticky top-12" />
        </aside>
      </div>
    </div>
  );
}

function Step({ index, step, title, children }: { index: number; step: number; title: string; children: ReactNode }) {
  return (
    <section data-step={index} hidden={index !== step} aria-label={title} className="swap">
      <h1 className="display mb-7 text-2xl">{title}</h1>
      <div className="grid gap-6">{children}</div>
    </section>
  );
}

function TargetDate({ today, onPick }: { today: string; onPick: (date: string) => void }) {
  const [date, setDate] = useState("");
  // Setting a field from code fires no input event, so the document is told directly.
  const pick = (value: string) => {
    setDate(value);
    onPick(value);
  };
  return (
    <div className="grid gap-3">
      <TextField name="targetDate" label="When do you want to ship?" type="date" min={today} max={addDays(today, 730)} value={date} onChange={(e) => setDate(e.target.value)} required />
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button key={p.days} variant="secondary" size="sm" aria-pressed={date === addDays(today, p.days)} className="aria-pressed:border-ink" onClick={() => pick(addDays(today, p.days))}>In {p.label}</Button>
        ))}
      </div>
    </div>
  );
}

function Milestones({ rows, setRows, canSuggest, root }: {
  rows: { key: number; value: string }[];
  setRows: (rows: { key: number; value: string }[]) => void;
  canSuggest: boolean;
  root: React.RefObject<HTMLDivElement | null>;
}) {
  const { state } = useFormState();
  const [drafting, startDrafting] = useTransition();
  const [draftError, setDraftError] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const error = state.fieldErrors?.milestones?.[0];
  const nextKey = () => Math.max(-1, ...rows.map((r) => r.key)) + 1;
  const focusRow = (i: number) => requestAnimationFrame(() => list.current?.querySelectorAll("input")[i]?.focus());

  function insertAfter(i: number) {
    if (rows.length >= 30) return;
    setRows([...rows.slice(0, i + 1), { key: nextKey(), value: "" }, ...rows.slice(i + 1)]);
    focusRow(i + 1);
  }

  function draft() {
    const value = (name: string) => root.current?.querySelector<HTMLInputElement>(`[name="${name}"]`)?.value ?? "";
    startDrafting(async () => {
      const result = await draftMilestones({ title: value("title"), definitionOfDone: value("definitionOfDone") });
      setDraftError(result.error ?? "");
      if (result.milestones) {
        const kept = rows.filter((r) => r.value.trim());
        const base = nextKey();
        setRows([...kept, ...result.milestones.map((v, i) => ({ key: base + i, value: v }))].slice(0, 30));
      }
    });
  }

  return (
    <fieldset className="grid gap-2" aria-describedby="milestones-hint">
      <legend className="mb-1.5 font-medium">Milestones</legend>
      <p id="milestones-hint" className="mb-2 text-sm text-muted">Three to six outcomes, in order. Progress is counted from these and nothing else.</p>
      <ol ref={list} className="grid">
        {rows.map((row, i) => (
          <li key={row.key} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-x-3">
            <span aria-hidden className={cn("w-5 pt-2.75 text-sm", row.value.trim() ? "text-ink" : "text-muted")}>{i + 1}</span>
            <input
              name="milestones" value={row.value} maxLength={140} autoComplete="off"
              aria-label={`Milestone ${i + 1}`} aria-invalid={Boolean(error) && i === 0}
              onChange={(e) => setRows(rows.map((r) => (r.key === row.key ? { ...r, value: e.target.value } : r)))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (i === rows.length - 1 || rows[i + 1]?.value) insertAfter(i);
                  else focusRow(i + 1);
                }
              }}
              className="control mb-2"
            />
            <Button variant="quiet" size="icon" disabled={rows.length === 1} aria-label={`Remove milestone ${i + 1}`} onClick={() => setRows(rows.filter((r) => r.key !== row.key))}>
              <X aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={rows.length >= 30} onClick={() => insertAfter(rows.length - 1)}><Plus aria-hidden />Add milestone</Button>
        {canSuggest && <Button variant="quiet" size="sm" onClick={draft} disabled={drafting}>{drafting ? "Drafting" : "Draft some with AI"}</Button>}
      </div>
      {draftError && <p role="alert" className="text-sm text-danger">{draftError}</p>}
    </fieldset>
  );
}

/** A second, tiny form: it must work even when the project fields are empty. */
function SkipForNow({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const name = useRef<HTMLInputElement>(null);
  return (
    <ActionForm
      action={onboardWithoutCommitment}
      className="mt-10 grid gap-2 border-t border-line pt-6"
      onSubmit={(e) => {
        const field = root.current?.querySelector<HTMLInputElement>('[name="displayName"]');
        if (field && !field.reportValidity()) return e.preventDefault();
        if (name.current && field) name.current.value = field.value;
      }}
    >
      <input ref={name} type="hidden" name="displayName" />
      <TimezoneInput />
      <p className="text-sm text-muted">Not sure which project yet? Put your ideas somewhere safe first and choose later.</p>
      <div><SubmitButton variant="secondary" size="sm" pendingLabel="One moment">Start with my ideas</SubmitButton></div>
    </ActionForm>
  );
}
