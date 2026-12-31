import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/**
 * Pills, so a button never looks like a field or a card.
 * One `primary` per view. If a screen seems to need two, one of them is `secondary`.
 */
const button = cva(
  "btn relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full font-medium whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,translate,scale] duration-150 ease-settle active:translate-y-px active:scale-[0.985] active:duration-50 disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-action text-on-action shadow-key hover:bg-[color-mix(in_oklab,var(--action),var(--ground)_18%)]",
        secondary: "border border-line bg-lift text-ink shadow-key hover:border-line-strong hover:bg-[color-mix(in_oklab,var(--lift),var(--ink)_4%)]",
        quiet: "text-muted hover:bg-[color-mix(in_oklab,var(--ground),var(--ink)_6%)] hover:text-ink",
        danger: "border border-danger/60 text-danger hover:border-danger hover:bg-danger hover:text-ground",
        /** Only for the act of shipping: the project's own colour. */
        ship: "bg-accent text-on-accent shadow-key hover:bg-[color-mix(in_oklab,var(--accent),var(--ink)_18%)]",
      },
      size: { sm: "h-9 px-4 text-sm", md: "h-10.5 px-5 text-[0.9375rem]", lg: "h-12 px-6.5 text-base", icon: "size-11 sm:size-9" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Variants = VariantProps<typeof button>;

export function Button({ variant, size, className, type = "button", ...props }: ComponentProps<"button"> & Variants) {
  return <button type={type} className={cn(button({ variant, size }), className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Variants) {
  return <Link className={cn(button({ variant, size }), className)} {...props} />;
}

/** The key that does the same thing. Hidden from assistive tech, which gets aria-keyshortcuts instead. */
export function Kbd({ children, className }: { children: string; className?: string }) {
  return (
    <kbd aria-hidden className={cn("hidden min-w-5 rounded-[4px] border border-current/30 px-1 text-center font-mono text-[0.75rem] leading-4.5 font-normal opacity-75 lg:inline-block", className)}>
      {children}
    </kbd>
  );
}
