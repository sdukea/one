import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/**
 * Buttons are keys: they rest on the surface, lift on hover and go down when pressed.
 * One `primary` per view. If a screen seems to need two, one of them is `secondary`.
 */
const button = cva(
  "btn relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-control font-medium whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,translate,scale] duration-150 ease-settle active:translate-y-px active:scale-[0.985] active:duration-50 disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-action font-semibold text-on-action shadow-key hover:bg-[color-mix(in_oklab,var(--action),var(--ground)_12%)] active:shadow-key-down",
        secondary: "border border-line bg-lift text-ink shadow-key hover:border-line-strong hover:bg-[color-mix(in_oklab,var(--lift),var(--ink)_6%)] active:shadow-key-down",
        quiet: "text-muted hover:bg-lift hover:text-ink",
        danger: "border border-danger/60 text-danger hover:border-danger hover:bg-danger hover:text-ground",
        /** Only for the act of shipping, and on the brass screen that follows. */
        ship: "bg-brass font-semibold text-on-brass shadow-key hover:bg-[color-mix(in_oklab,var(--brass),white_16%)] active:shadow-key-down",
        onBrass: "bg-on-brass font-semibold text-brass hover:bg-[color-mix(in_oklab,var(--on-brass),var(--brass)_14%)]",
        onBrassQuiet: "border border-on-brass/50 text-on-brass hover:border-on-brass hover:bg-on-brass/8",
      },
      size: { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-base", lg: "h-13 px-7 text-lg", icon: "size-11 sm:size-9" },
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
