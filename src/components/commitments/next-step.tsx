"use client";

import { useState } from "react";
import { checkIn } from "@/actions/commitments";
import { Button } from "@/components/ui/button";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";

/** The answer to "what should I do next?", and the fastest way to replace it. */
export function NextStep({ commitmentId, nextStep, milestone }: { commitmentId: string; nextStep: string; milestone: string | null }) {
  const [mode, setMode] = useState<"view" | "done" | "checkin">("view");
  const close = () => setMode("view");
  return (
    <section aria-labelledby="next-heading" className="grid gap-6">
      <div className="grid gap-3">
        <h2 id="next-heading" className="text-muted">Do this next</h2>
        <p className="display text-3xl break-words">{nextStep || milestone || "Decide the next small thing"}</p>
        {milestone && nextStep && nextStep !== milestone && <p className="text-muted">Current milestone: {milestone}</p>}
      </div>

      {mode === "view" && (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setMode("done")}>{nextStep ? "Done, what’s next?" : "Set the next step"}</Button>
          <Button variant="secondary" onClick={() => setMode("checkin")}>Check in</Button>
        </div>
      )}

      {mode === "done" && (
        <ActionForm key="done" action={checkIn} onSuccess={close} className="grid max-w-xl gap-4">
          <input type="hidden" name="commitmentId" value={commitmentId} />
          <input type="hidden" name="accomplished" value={nextStep} />
          <TextField name="nextStep" label="What’s the next small thing?" hint="Something you could finish in one sitting." maxLength={200} autoComplete="off" autoFocus required />
          <div className="flex gap-2"><SubmitButton pendingLabel="Saving">Save next step</SubmitButton><Button variant="quiet" onClick={close}>Cancel</Button></div>
        </ActionForm>
      )}

      {mode === "checkin" && (
        <ActionForm key="checkin" action={checkIn} onSuccess={close} className="grid max-w-xl gap-4">
          <input type="hidden" name="commitmentId" value={commitmentId} />
          <p className="text-muted">Fill in whatever is useful. One line is plenty.</p>
          <TextArea name="workedOn" label="What did you work on?" rows={2} maxLength={1000} autoFocus />
          <TextArea name="accomplished" label="What got finished?" optional rows={2} maxLength={1000} />
          <TextField name="nextStep" label="What’s next?" optional maxLength={200} autoComplete="off" />
          <TextField name="blocker" label="What’s in the way?" optional maxLength={500} autoComplete="off" />
          <div className="flex gap-2"><SubmitButton pendingLabel="Saving">Save check-in</SubmitButton><Button variant="quiet" onClick={close}>Cancel</Button></div>
        </ActionForm>
      )}
    </section>
  );
}
