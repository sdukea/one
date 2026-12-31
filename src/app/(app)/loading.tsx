/** The shape of what's coming, so nothing jumps when it arrives. */
export default function Loading() {
  return (
    <div role="status" className="grid gap-10">
      <span className="sr-only">Loading</span>
      <div aria-hidden className="grid animate-pulse gap-10">
        <div className="grid gap-4"><span className="h-10 w-2/5 rounded-control bg-raised" /><span className="h-5 w-3/5 rounded-control bg-raised" /></div>
        <span className="h-64 rounded-panel bg-raised" />
        <div className="grid gap-3"><span className="h-5 w-4/5 rounded-control bg-raised" /><span className="h-5 w-3/5 rounded-control bg-raised" /></div>
      </div>
    </div>
  );
}
