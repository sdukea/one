import type { ReactNode } from "react";

export function PageHeader({ title, action, children }: { title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
      <div className="grid max-w-2xl gap-1.5">
        <h1 className="display text-2xl break-words">{title}</h1>
        {children && <div className="text-muted">{children}</div>}
      </div>
      {action}
    </header>
  );
}
