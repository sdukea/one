"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { sendFeedback } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, CheckField, SelectField, SubmitButton, TextArea } from "@/components/ui/form";

export function Feedback() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const pathname = usePathname();
  return (
    <>
      <button type="button" onClick={() => { setSent(false); setOpen(true); }} className="text-link py-2">
        Send feedback
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={sent ? "Thank you" : "Send feedback"}>
        {sent ? (
          <div className="grid justify-items-start gap-5">
            <p>Your note is saved and a person will read it.</p>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </div>
        ) : (
          <ActionForm action={sendFeedback} onSuccess={() => setSent(true)} className="grid gap-4">
            <input type="hidden" name="page" value={pathname} />
            <SelectField name="kind" label="What kind?" defaultValue="bug">
              <option value="bug">Something is broken</option>
              <option value="confusing">Something is confusing</option>
              <option value="missing">Something is missing</option>
              <option value="suggestion">I have a suggestion</option>
            </SelectField>
            <TextArea name="message" label="What happened?" rows={4} maxLength={2000} required />
            <CheckField name="mayQuote" label="You may quote this publicly, without my name" />
            <div><SubmitButton pendingLabel="Sending">Send feedback</SubmitButton></div>
          </ActionForm>
        )}
      </Dialog>
    </>
  );
}
