"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { setVisibility } from "@/actions/account";
import { ActionForm, CheckField, SubmitButton } from "@/components/ui/form";
import { CopyButton } from "@/components/ui/copy-button";

export function ShareSettings({ id, isPublic, showDescription, showLinks, url }: { id: string; isPublic: boolean; showDescription: boolean; showLinks: boolean; url: string }) {
  const [on, setOn] = useState(isPublic);
  return (
    <section aria-labelledby="share" className="grid content-start gap-5">
      <h2 id="share" className="font-semibold">Share it</h2>
      <a href={`/shipped/${id}/card`} download className="text-link inline-flex items-center gap-2"><Download aria-hidden className="size-4" />Download the card as an image</a>
      <ActionForm action={setVisibility} className="grid gap-3">
        <input type="hidden" name="id" value={id} />
        <CheckField name="isPublic" label="Give this project a public page" hint="Shows the name, your display name, the dates and how many milestones it took." defaultChecked={isPublic} onChange={(e) => setOn(e.target.checked)} />
        {on && (
          <div className="grid gap-3 pl-7">
            <CheckField name="showDescription" label="Include the description" defaultChecked={showDescription} />
            <CheckField name="showLinks" label="Include the live and repository links" defaultChecked={showLinks} />
          </div>
        )}
        <p className="text-sm text-muted">What you learned, your reasons and your notes are never shown.</p>
        <div><SubmitButton variant="secondary" size="sm" pendingLabel="Saving">Save sharing</SubmitButton></div>
      </ActionForm>
      {isPublic && (
        <div className="flex flex-wrap gap-2">
          <CopyButton value={url} variant="secondary" size="sm">Copy link</CopyButton>
          <a href={url} target="_blank" rel="noreferrer" className="text-link px-2 py-1.5 text-sm">Open public page</a>
        </div>
      )}
    </section>
  );
}
