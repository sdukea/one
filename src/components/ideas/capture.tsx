"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { captureIdea } from "@/actions/ideas";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";

/** Press I, type, press Enter. The dialog closes itself so you can go back to work. */
export function CaptureIdea() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing = target.closest("input, textarea, select, [contenteditable], dialog");
      if (e.key.toLowerCase() !== "i" || e.metaKey || e.ctrlKey || e.altKey || typing) return;
      e.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3500);
    return () => clearTimeout(timer);
  }, [saved]);

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-keyshortcuts="i">
        <Plus aria-hidden />
        <span>Idea</span>
        <kbd aria-hidden className="hidden font-mono text-sm text-muted lg:inline">I</kbd>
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
          <p className="rounded-control border border-line bg-raised px-4 py-2.5 text-sm shadow-float">
            Idea saved. It will keep.
          </p>
        )}
      </div>
    </>
  );
}
