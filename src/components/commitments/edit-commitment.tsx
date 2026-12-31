"use client";

import { useState } from "react";
import { editCommitment } from "@/actions/commitments";
import { Button } from "@/components/ui/button";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import type { Commitment } from "@/services/commitments";

export function EditCommitment({ commitment: c }: { commitment: Commitment }) {
  const [open, setOpen] = useState(false);
  if (!open) return <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Edit details</Button>;
  return (
    <ActionForm action={editCommitment} onSuccess={() => setOpen(false)} className="grid w-full max-w-xl gap-5">
      <input type="hidden" name="id" value={c.id} />
      <TextField name="title" label="Project name" defaultValue={c.title} maxLength={80} required autoFocus />
      <TextArea name="description" label="What is it?" optional defaultValue={c.description} maxLength={500} rows={2} />
      <TextArea name="problem" label="What problem does it solve?" optional defaultValue={c.problem} maxLength={500} rows={2} />
      <TextArea name="definitionOfDone" label="It’s done when…" hint="Your original wording is kept alongside any change." defaultValue={c.definition_of_done} maxLength={1000} required />
      <TextField name="targetDate" label="Shipping date" type="date" defaultValue={c.target_date} required />
      <div className="flex gap-2"><SubmitButton pendingLabel="Saving">Save changes</SubmitButton><Button variant="quiet" onClick={() => setOpen(false)}>Cancel</Button></div>
    </ActionForm>
  );
}
