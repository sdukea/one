import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { suggestMilestones } from "@/lib/ai/suggest";
import { decryptToken, encryptToken, hashVisitor, safeEqual, signUnsubscribe } from "@/lib/crypto";
import { renderWeeklyEmail } from "@/lib/email/weekly";
import { getRepository } from "@/lib/github/client";

beforeAll(() => {
  Object.assign(process.env, {
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000", NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "x".repeat(24), SUPABASE_SECRET_KEY: "x".repeat(24),
    APP_SECRET: Buffer.alloc(32, 7).toString("base64"), OPENAI_API_KEY: "test",
  });
});
afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("crypto", () => {
  it("round-trips a token, with a different ciphertext each time", () => {
    const [a, b] = [encryptToken("gho_secret", "user-1"), encryptToken("gho_secret", "user-1")];
    expect(a).not.toBe(b);
    expect(a).not.toContain("gho_");
    expect(decryptToken(a, "user-1")).toBe("gho_secret");
  });
  it("refuses a ciphertext moved to another user or altered", () => {
    const sealed = encryptToken("gho_secret", "user-1");
    expect(() => decryptToken(sealed, "user-2")).toThrow();
    const bytes = Buffer.from(sealed, "base64");
    bytes[bytes.length - 1]! ^= 1;
    expect(() => decryptToken(bytes.toString("base64"), "user-1")).toThrow();
  });
  it("compares, signs and hashes", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(signUnsubscribe("a")).not.toBe(signUnsubscribe("b"));
    expect(hashVisitor("2026-01-01", "1.2.3.4")).not.toBe(hashVisitor("2026-01-02", "1.2.3.4"));
  });
});

describe("GitHub client", () => {
  const repo = { full_name: "a/b", html_url: "https://github.com/a/b", description: null, language: "Go", open_issues_count: 1, pushed_at: null, private: false };
  const stub = (handler: (url: string) => Response | Error) => {
    const fetch = vi.fn(async (url: string) => {
      const r = handler(url);
      if (r instanceof Error) throw r;
      return r;
    });
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  it("shows an empty repository even though its commits request fails", async () => {
    stub((url) => (url.includes("/commits") ? json({}, 409) : json(repo)));
    expect(await getRepository("a/b")).toMatchObject({ ok: true, data: { commits: [] } });
  });
  it("names the failure and does not retry a refusal", async () => {
    const fetch = stub(() => json({}, 403));
    expect(await getRepository("a/b")).toEqual({ ok: false, error: "rate_limited" });
    expect(fetch).toHaveBeenCalledTimes(2);
    stub(() => json({}, 404));
    expect(await getRepository("a/b")).toEqual({ ok: false, error: "not_found" });
  });
  it("retries a server error or dropped connection once", async () => {
    const fetch = stub(() => new Error("socket hang up"));
    expect(await getRepository("a/b")).toEqual({ ok: false, error: "unavailable" });
    expect(fetch).toHaveBeenCalledTimes(4);
  });
});

describe("milestone suggestions", () => {
  const reply = (content: string) => vi.stubGlobal("fetch", async () => json({ choices: [{ message: { content } }] }));
  it("accepts a well-formed answer and nothing else", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    reply('{"milestones":["Schema"," Deploy "]}');
    expect(await suggestMilestones({ title: "x", definitionOfDone: "y" })).toEqual(["Schema", "Deploy"]);
    reply("Sure! Here are some milestones");
    expect(await suggestMilestones({ title: "x", definitionOfDone: "y" })).toBeNull();
    vi.stubGlobal("fetch", async () => json({}, 500));
    expect(await suggestMilestones({ title: "x", definitionOfDone: "y" })).toBeNull();
  });
});

describe("weekly email", () => {
  it("escapes what people typed", () => {
    const mail = renderWeeklyEmail(
      { user_id: "u", email: "a@b.co", display_name: "<img src=x>", project: "A\r\nBcc: x", done: 1, total: 2, next_step: "<b>" }, "https://one.test", "https://one.test/u",
    );
    expect(mail.html).not.toContain("<img");
    expect(mail.html).not.toContain("<b>");
    expect(mail.subject).toBe("Your week on A Bcc: x");
    expect(mail.text).toContain("1 of 2 milestones done");
  });
});
