"use client";

import { setShortcutsEnabled, useShortcutsEnabled } from "@/lib/client/shortcuts";

const KEYS = [["I", "Capture an idea, on any page"], ["N", "Finish the next step, on Today"], ["C", "Check in, on Today"]] as const;

export function ShortcutSettings() {
  const enabled = useShortcutsEnabled();
  return (
    <>
      <label className="flex items-center gap-3 justify-self-start font-medium">
        <input type="checkbox" checked={enabled} onChange={(e) => setShortcutsEnabled(e.target.checked)} className="choice tick size-5 rounded-[5px]" />
        Use keyboard shortcuts
      </label>
      <dl className="grid gap-2.5">
        {KEYS.map(([key, does]) => (
          <div key={key} className="flex items-center gap-3">
            <dt><kbd className="inline-block min-w-7 rounded-[5px] border border-line-strong bg-lift px-1.5 text-center font-mono text-sm shadow-key">{key}</kbd></dt>
            <dd className="text-muted">{does}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
