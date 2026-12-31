"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { captureIdea } from "@/actions/ideas";
import { Button, Kbd } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { useShortcut } from "@/lib/client/shortcuts";

/** Press I, type, press Enter. The dialog closes itself so you can go back to work. */
export function CaptureIdea() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  useShortcut("i", () => setOpen(true));

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3500);
    return () => clearTimeout(timer);
  }, [saved]);

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-keyshortcuts="i" className="md:h-10 md:w-full md:justify-start">
        <Plus aria-hidden />
        <span><span className="hidden md:inline">Capture an </span><span className="capitalize md:normal-case">idea</span></span>
        <Kbd className="ml-auto">I</Kbd>
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Capture an idea">
        <ActionForm
          action={captureIdea}
          onSuccess={() => {
            setOpen(false);
            setSaved(true);
          }}
          className="grid gap-4"
        >
          <TextField name="title" label="What’s the idea?" autoFocus autoComplete="off" maxLength={120} required />
          <TextArea name="description" label="Anything you’d forget" optional rows={2} maxLength={1000} />
          <div className="flex items-center gap-4">
            <SubmitButton pendingLabel="Saving">Save idea</SubmitButton>
            <p className="text-sm text-muted">Then back to work.</p>
          </div>
        </ActionForm>
      </Dialog>
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center sm:bottom-6">
        {saved && (
          <p className="swap flex items-center gap-2.5 rounded-control border border-line-strong bg-lift px-4 py-3 text-sm font-medium shadow-float">
            <Check aria-hidden className="size-4" />Idea saved. It will keep.
          </p>
        )}
      </div>
    </>
  );
}
