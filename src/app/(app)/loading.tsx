export default function Loading() {
  return (
    <div role="status" className="grid grid-cols-[auto_minmax(0,1fr)] gap-6">
      <span className="h-64 w-2.5 animate-pulse rounded-[2px] border border-line-strong" aria-hidden />
      <span className="text-muted">Loading</span>
    </div>
  );
}
