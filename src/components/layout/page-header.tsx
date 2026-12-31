import type { ReactNode } from "react";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-10 grid max-w-2xl gap-3">
      <h1 className="display text-3xl">{title}</h1>
      {children && <div className="text-lg text-muted">{children}</div>}
    </header>
  );
}
