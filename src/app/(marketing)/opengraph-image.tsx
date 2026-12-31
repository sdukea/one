import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SAMPLE } from "@/components/artwork/sample";
import { artworkPng } from "@/lib/png";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "ONE: Your next idea can wait.";

export default async function Image() {
  const semibold = await readFile(path.join(process.cwd(), "src/assets/mona-sans-600.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Mona" }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- drawn into a PNG, not a page */}
        <img src={artworkPng(SAMPLE.seed, size.width, size.height, 1, 5)} width={size.width} height={size.height} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, width: 1040, height: 430, borderRadius: 32, background: "#ffffff", color: "#181818" }}>
          <span style={{ fontSize: 34 }}>ONE</span>
          <span style={{ fontSize: 100, letterSpacing: -4, lineHeight: 1.02, maxWidth: 720, textAlign: "center", justifyContent: "center" }}>Your next idea can wait.</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Mona", data: semibold, weight: 600 }] },
  );
}
