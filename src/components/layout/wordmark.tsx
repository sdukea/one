import { cn } from "@/lib/cn";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-bold tracking-[-0.03em]", className)}>
      <span aria-hidden className="h-4.5 w-1.5 rounded-[2px] bg-current" />
      ONE
    </span>
  );
}
