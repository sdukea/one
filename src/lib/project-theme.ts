import type { CSSProperties } from "react";
import { paletteOf } from "@/domain/artwork";

/** Spread on an element to give everything inside it that project's accent colour. */
export const projectTheme = (seed: number) => ({ "data-project": "", style: { "--project": paletteOf(seed).accent } as CSSProperties });
