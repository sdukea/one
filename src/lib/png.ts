import "server-only";
import { deflateSync } from "node:zlib";
import { drawArtwork } from "@/domain/artwork";

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = CRC[(crc ^ b) & 0xff]! ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/** Artwork as a PNG data URI for the share-image renderer, which has no canvas. Each pixel becomes `cell` pixels. */
export function artworkPng(seed: number, width: number, height: number, focus: number, cell: number): string {
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const pixels = drawArtwork(seed, cols, rows, focus);
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    let to = y * (width * 3 + 1) + 1;
    const row = Math.floor(y / cell) * cols;
    for (let x = 0; x < width; x++) {
      const from = (row + Math.floor(x / cell)) * 4;
      raw[to++] = pixels[from]!;
      raw[to++] = pixels[from + 1]!;
      raw[to++] = pixels[from + 2]!;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}
