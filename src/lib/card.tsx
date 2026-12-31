import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { seedOf } from "@/domain/artwork";
import { formatInstant, plural } from "@/domain/dates";
import { artworkPng } from "@/lib/png";

export const CARD_SIZE = { width: 1200, height: 630 };
const font = (weight: 400 | 600) => readFile(path.join(process.cwd(), "src/assets", `mona-sans-${weight}.ttf`));

export interface CardData {
  title: string;
  builder: string;
  milestones: number;
  startedAt: string;
  shippedAt: string;
  description: string | null;
  link: string | null;
}

/** The completion card: the finished picture, and under it what was finished. */
export async function renderCard(card: CardData) {
  const [regular, semibold] = await Promise.all([font(400), font(600)]);
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  const height = card.title.length > 24 ? 260 : 310;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#ffffff", color: "#181818", fontFamily: "Mona" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a PNG, not a page */}
        <img src={artworkPng(seedOf(card.startedAt), CARD_SIZE.width, height, 1, 4)} width={CARD_SIZE.width} height={height} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "36px 56px 40px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", fontWeight: 600, letterSpacing: -2.5, lineHeight: 1.05, fontSize: card.title.length > 44 ? 54 : card.title.length > 24 ? 66 : 84 }}>{card.title}</div>
            {card.description && <div style={{ display: "flex", fontSize: 27, lineHeight: 1.35, color: "#61615d" }}>{clip(card.description, 84)}</div>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 25, color: "#61615d" }}>
            <span>{card.builder ? `${clip(card.builder, 28)} shipped this` : "Shipped"} {formatInstant(card.shippedAt, "UTC")}, {plural(card.milestones, "milestone")}</span>
            <span style={{ display: "flex", gap: 24 }}>{card.link && <span>{clip(card.link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), 26)}</span>}<span style={{ color: "#181818", fontWeight: 600 }}>ONE</span></span>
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
