"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./button";

/** A thin wrapper over <dialog>: focus trap, Escape, inertness and top layer come from the browser. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
      // The browser focuses the first button, which is Close. People came here to type.
      dialog.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")?.focus();
    }
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] max-w-none rounded-panel border border-line bg-raised text-ink shadow-float"
    >
      {open && (
        <div className="grid gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-xl font-semibold tracking-tight">{title}</h2>
            <Button variant="quiet" size="icon" onClick={onClose} aria-label="Close" className="-mt-1 -mr-2"><X /></Button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
