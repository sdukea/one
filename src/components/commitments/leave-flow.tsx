"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { leaveCommitment, sleepOnLeaving, stayWithCommitment } from "@/actions/commitments";
import { LineMark } from "@/components/line/line";
import { Button } from "@/components/ui/button";
import { ActionForm, RadioGroup, SubmitButton, TextArea } from "@/components/ui/form";
import { LEAVE_PROMPTS, LEAVE_REASON_LABELS, LEAVE_REASONS, type LeaveReason } from "@/domain/commitment";

interface Props {
  commitment: { id: string; title: string; reason: string; originalDone: string; done: number; total: number; started: string };
  idea: { id: string; title: string } | null;
  coolingOffHours: number;
}

export function LeaveFlow({ commitment: c, idea, coolingOffHours }: Props) {
  const [reason, setReason] = useState<LeaveReason | null>(idea ? "better_opportunity" : null);
  const [explanation, setExplanation] = useState("");
  const [reflecting, setReflecting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (reflecting) heading.current?.focus();
  }, [reflecting]);

  if (!reflecting || !reason) {
    return (
      <form
        className="grid max-w-2xl gap-8"
        onSubmit={(e: SubmitEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (reason) setReflecting(true);
        }}
      >
        <h1 className="display text-3xl">Why are you leaving what you started?</h1>
        <p className="text-lg text-muted">
          {idea ? `To start “${idea.title}”, you’d first step away from ${c.title}. ` : ""}Some of these are good reasons. Pick the closest one.
        </p>
        <RadioGroup name="reason" legend="Reason" defaultValue={reason ?? undefined} onChange={(v) => setReason(v as LeaveReason)} options={LEAVE_REASONS.map((value) => ({ value, label: LEAVE_REASON_LABELS[value] }))} />
        <TextArea name="explanation" label="Anything to add?" optional maxLength={1000} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        <div className="flex flex-wrap gap-3"><Button type="submit" size="lg">Continue</Button></div>
      </form>
    );
  }

  const hidden = (
    <>
      <input type="hidden" name="commitmentId" value={c.id} />
      <input type="hidden" name="reason" value={reason} />
      <input type="hidden" name="explanation" value={explanation} />
    </>
  );

  return (
    <div className="swap grid gap-12 @4xl:grid-cols-2 @4xl:gap-16">
      <section aria-label="What you started" className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-6">
        <LineMark done={c.done} total={c.total} className="min-h-72" />
        <div className="grid content-start gap-7">
          <div>
            <h1 ref={heading} tabIndex={-1} className="display text-2xl break-words outline-none">{c.title}</h1>
            <p className="mt-2 text-muted">{c.done} of {c.total} milestones done since {c.started}.</p>
          </div>
          <Quote term="When you started, you wrote" text={c.reason} />
          <Quote term="It would be done when" text={c.originalDone} />
          <Quote term="Today, you said" text={explanation || LEAVE_REASON_LABELS[reason]} />
        </div>
      </section>

      <div className="grid content-start gap-8">
        <p className="text-xl leading-relaxed">{LEAVE_PROMPTS[reason]}</p>
        <div className="flex flex-wrap items-start gap-3">
          <ActionForm action={stayWithCommitment} className="grid gap-2">{hidden}<SubmitButton pendingLabel="One moment">Stay with {c.title.length > 20 ? "it" : c.title}</SubmitButton></ActionForm>
          {coolingOffHours > 0 && (
            <ActionForm action={sleepOnLeaving} className="grid gap-2">{hidden}<SubmitButton variant="secondary" pendingLabel="One moment">Sleep on it for {coolingOffHours} hours</SubmitButton></ActionForm>
          )}
        </div>
        <ActionForm action={leaveCommitment} className="grid gap-5 rounded-panel border border-line bg-raised p-5 sm:p-6">
          {hidden}
          {idea && <input type="hidden" name="ideaId" value={idea.id} />}
          <TextArea name="reflection" label="What will you take with you?" hint="A lesson, a piece of code, a decision. It’s kept with the project." optional maxLength={2000} />
          <div className="flex flex-wrap gap-3">
            <SubmitButton name="outcome" value="paused" variant="secondary">Pause it</SubmitButton>
            <SubmitButton name="outcome" value="abandoned" variant="secondary">Leave it for good</SubmitButton>
          </div>
          <p className="text-sm text-muted">A paused project keeps its milestones and can be picked up again. A project you leave stays in your history.</p>
        </ActionForm>
      </div>
    </div>
  );
}

function Quote({ term, text }: { term: string; text: string }) {
  return (
    <div className="grid gap-1">
      <p className="text-muted">{term}</p>
      <p className="text-lg whitespace-pre-line break-words">{text}</p>
    </div>
  );
}
