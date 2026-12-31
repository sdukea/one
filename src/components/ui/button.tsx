import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap select-none transition-[background-color,border-color,opacity,transform] duration-150 active:translate-y-px disabled:opacity-50 disabled:active:translate-y-0 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-action text-on-action hover:opacity-88",
        secondary: "border border-line-strong text-ink hover:border-ink",
        quiet: "text-muted hover:text-ink hover:bg-raised",
        danger: "border border-danger text-danger hover:bg-danger hover:text-ground",
        /** Only for the act of shipping, and on the brass screen that follows. */
        ship: "bg-brass text-on-brass hover:opacity-90",
        onBrass: "bg-on-brass text-brass hover:opacity-90",
        onBrassQuiet: "border border-on-brass/50 text-on-brass hover:border-on-brass",
      },
      size: { sm: "h-9 px-3 text-sm", md: "h-11 px-5 text-base", lg: "h-13 px-7 text-lg", icon: "size-11 sm:size-9" },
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
