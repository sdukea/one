import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "ONE: Your next idea can wait.";

export default async function Image() {
  const semibold = await readFile(path.join(process.cwd(), "src/assets/mona-sans-600.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#13211d", color: "#e6ede7", padding: 56, gap: 56, fontFamily: "Mona" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 40, gap: 8 }}>
          {[0, 0, 0, 1, 1].map((d, i) => <div key={i} style={{ flex: 1, borderRadius: 3, border: d ? "none" : "3px solid #5f7a6e", background: d ? "#e3be62" : "transparent" }} />)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <span style={{ fontSize: 32 }}>ONE</span>
          <span style={{ fontSize: 148, letterSpacing: -6, lineHeight: 0.95, maxWidth: 900 }}>Your next idea can wait.</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Mona", data: semibold, weight: 600 }] },
  );
}
