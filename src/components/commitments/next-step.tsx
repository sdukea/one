"use client";

import { useState } from "react";
import { checkIn } from "@/actions/commitments";
import { Button, Kbd } from "@/components/ui/button";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/cn";
import { useShortcut } from "@/lib/client/shortcuts";

/** The answer to "what should I do next?", and the fastest way to replace it. */
export function NextStep({ commitmentId, nextStep, milestone }: { commitmentId: string; nextStep: string; milestone: string | null }) {
  const [mode, setMode] = useState<"view" | "done" | "checkin">("view");
  // Only a step that changed while you watched should move. A page load is not a change.
  const [initial] = useState(nextStep);
  const close = () => setMode("view");
  const viewing = mode === "view";
  useShortcut("n", () => setMode("done"), viewing);
  useShortcut("c", () => setMode("checkin"), viewing);

  return (
    <Panel aria-labelledby="next-heading" className="grid content-between gap-10 sm:p-9 @3xl:min-h-88">
      <div className="grid gap-4">
        <h2 id="next-heading" className="text-muted">Do this next</h2>
        <p key={nextStep} className={cn("display text-3xl break-words", nextStep !== initial && "swap")}>{nextStep || milestone || "Decide the next small thing"}</p>
        {milestone && nextStep && nextStep !== milestone && <p className="text-muted">Current milestone: {milestone}</p>}
      </div>

      {viewing && (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setMode("done")} aria-keyshortcuts="n">{nextStep ? "Done, what’s next?" : "Set the next step"}<Kbd>N</Kbd></Button>
          <Button variant="secondary" onClick={() => setMode("checkin")} aria-keyshortcuts="c">Check in<Kbd>C</Kbd></Button>
        </div>
      )}

      {mode === "done" && (
        <ActionForm key="done" action={checkIn} onSuccess={close} onKeyDown={(e) => e.key === "Escape" && close()} className="swap grid gap-4 border-t border-line pt-6">
          <input type="hidden" name="commitmentId" value={commitmentId} />
          <input type="hidden" name="accomplished" value={nextStep} />
          <TextField name="nextStep" label="What’s the next small thing?" hint="Something you could finish in one sitting." maxLength={200} autoComplete="off" autoFocus required />
          <div className="flex gap-2"><SubmitButton pendingLabel="Saving">Save next step</SubmitButton><Button variant="quiet" onClick={close}>Cancel</Button></div>
        </ActionForm>
      )}

      {mode === "checkin" && (
        <ActionForm key="checkin" action={checkIn} onSuccess={close} onKeyDown={(e) => e.key === "Escape" && close()} className="swap grid gap-5 border-t border-line pt-6">
          <input type="hidden" name="commitmentId" value={commitmentId} />
          <p className="text-muted">Fill in whatever is useful. One line is plenty.</p>
          <div className="grid gap-5 @3xl:grid-cols-2">
            <TextArea name="workedOn" label="What did you work on?" rows={2} maxLength={1000} autoFocus />
            <TextArea name="accomplished" label="What got finished?" optional rows={2} maxLength={1000} />
            <TextField name="nextStep" label="What’s next?" optional maxLength={200} autoComplete="off" />
            <TextField name="blocker" label="What’s in the way?" optional maxLength={500} autoComplete="off" />
          </div>
          <div className="flex gap-2"><SubmitButton pendingLabel="Saving">Save check-in</SubmitButton><Button variant="quiet" onClick={close}>Cancel</Button></div>
        </ActionForm>
      )}
    </Panel>
  );
}
