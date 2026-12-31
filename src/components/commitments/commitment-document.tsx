import { cn } from "@/lib/cn";

export interface DocumentParts {
  title?: string;
  reason?: string;
  definitionOfDone?: string;
  targetDate?: string;
  milestones?: string[];
}

/** The commitment, written as the promise it is. Blanks stay blank until the person fills them. */
export function CommitmentDocument({ title, reason, definitionOfDone, targetDate, milestones = [], className }: DocumentParts & { className?: string }) {
  return (
    <div className={cn("grid content-start gap-6 rounded-panel border border-line bg-raised p-6 shadow-plate sm:p-7", className)}>
      <p className="text-lg font-medium">I’m going to finish <Blank text={title} width="w-32" strong />.</p>
      <Clause term="Because"><Blank text={reason} width="w-4/5" /></Clause>
      <Clause term="It’s done when"><Blank text={definitionOfDone} width="w-3/5" /></Clause>
      <Clause term="By"><Blank text={targetDate} width="w-28" /></Clause>
      <Clause term="In this order">
        {milestones.length === 0 ? <Blank width="w-2/3" /> : (
          <ol className="grid gap-1.5">
            {milestones.map((m, i) => (
              <li key={i} className="swap grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 leading-snug">
                <span aria-hidden className="mt-1 size-4 rounded-[5px] border-[1.5px] border-line-strong" /><span className="break-words">{m}</span>
              </li>
            ))}
          </ol>
        )}
      </Clause>
    </div>
  );
}

function Clause({ term, children }: { term: string; children: React.ReactNode }) {
  return <div className="grid gap-1"><p className="text-sm text-muted">{term}</p><div className="leading-snug break-words whitespace-pre-line">{children}</div></div>;
}

function Blank({ text, width, strong }: { text?: string; width: string; strong?: boolean }) {
  if (text?.trim()) return <span className={cn("break-words", strong && "font-semibold")}>{text}</span>;
  return <span aria-hidden className={cn("inline-block h-[1em] max-w-full border-b border-dashed border-line-strong align-baseline", width)} />;
}
