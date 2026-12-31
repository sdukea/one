import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { formatInstant, plural } from "@/domain/dates";

export const CARD_SIZE = { width: 1200, height: 630 };
const font = (weight: 400 | 600) => readFile(path.join(process.cwd(), "src/assets", `mona-sans-${weight}.ttf`));

export interface CardData {
  title: string;
  builder: string;
  milestones: number;
  shippedAt: string;
  description: string | null;
  link: string | null;
}

/** The completion card. One brass segment per milestone, stacked into the numeral 1. */
export async function renderCard(card: CardData) {
  const [regular, semibold] = await Promise.all([font(400), font(600)]);
  const segments = Math.min(card.milestones, 30);
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#13211d", color: "#e6ede7", fontFamily: "Mona" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 96, padding: "56px 0 56px 56px", gap: segments > 12 ? 4 : 8 }}>
          {Array.from({ length: segments }, (_, i) => (
            <div key={i} style={{ flex: 1, background: "#e3be62", borderRadius: 3 }} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "56px 64px 56px 48px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#9db2a7" }}>
            <span>{card.builder ? `${clip(card.builder, 40)} shipped` : "Shipped"}</span>
            <span style={{ color: "#e6ede7", fontWeight: 600 }}>ONE</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", fontWeight: 600, letterSpacing: -3, lineHeight: 1, fontSize: card.title.length > 44 ? 68 : card.title.length > 20 ? 92 : 124 }}>{card.title}</div>
            {card.description && <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, color: "#9db2a7" }}>{clip(card.description, 120)}</div>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
            <span style={{ color: "#e3be62" }}>{plural(card.milestones, "milestone")}, {formatInstant(card.shippedAt, "UTC")}</span>
            {card.link && <span style={{ color: "#9db2a7" }}>{clip(card.link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), 38)}</span>}
          </div>
        </div>
      </div>
    ),
    {
      ...CARD_SIZE,
      fonts: [
        { name: "Mona", data: regular, weight: 400 },
        { name: "Mona", data: semibold, weight: 600 },
      ],
    },
  );
}
