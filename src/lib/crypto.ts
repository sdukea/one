import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/** One root secret, separate derived keys, so no key is used for two jobs. */
const keyFor = (purpose: "tokens" | "unsubscribe" | "visitors") =>
  Buffer.from(hkdfSync("sha256", Buffer.from(env().APP_SECRET, "base64"), "", `one:${purpose}`, 32));

/** AES-256-GCM. userId is authenticated data: a ciphertext copied to another row won't decrypt. */
export function encryptToken(plain: string, userId: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor("tokens"), iv).setAAD(Buffer.from(userId));
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function decryptToken(sealed: string, userId: string): string {
  const raw = Buffer.from(sealed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", keyFor("tokens"), raw.subarray(0, 12), { authTagLength: 16 })
    .setAAD(Buffer.from(userId))
    .setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

export const signUnsubscribe = (userId: string) =>
  createHmac("sha256", keyFor("unsubscribe")).update(userId).digest("base64url");

export const hashVisitor = (...parts: string[]) =>
  createHmac("sha256", keyFor("visitors")).update(parts.join("\n")).digest("hex");

/** Compares secrets without leaking, through timing, how much of a guess was right. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
