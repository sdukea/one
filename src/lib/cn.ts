import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["sm", "base", "lg", "xl", "2xl", "3xl", "hero"] }] } },
});

export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs));
