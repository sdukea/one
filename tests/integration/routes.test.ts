import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { admin, commit, newUser, removeUsers, type TestUser } from "./helpers";

let user: TestUser;
beforeAll(async () => {
  Object.assign(process.env, { CRON_SECRET: "cron-secret", RESEND_API_KEY: "test", EMAIL_FROM: "ONE <one@example.test>" });
  user = await newUser();
  await commit(user);
  await user.db.from("profiles").update({ weekly_email_opt_in: true, display_name: "Ada" }).eq("id", user.id);
});
afterEach(() => vi.unstubAllGlobals());
afterAll(removeUsers);

const optedIn = async () => (await admin.from("profiles").select("weekly_email_opt_in").eq("id", user.id).single()).data?.weekly_email_opt_in;

describe("weekly email", () => {
  it("rejects callers without the secret", async () => {
    const { GET } = await import("@/app/api/cron/weekly-review/route");
    for (const headers of [{}, { authorization: "Bearer wrong" }] as HeadersInit[]) {
      expect((await GET(new NextRequest("http://x.test/api/cron/weekly-review", { headers }))).status).toBe(401);
    }
  });

  it("sends once, and the link inside it unsubscribes only on confirmation", async () => {
    const sent: { to: string; text: string; headers: Record<string, string> }[] = [];
    const real = globalThis.fetch;
    // Only Resend is replaced. The database is real.
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).startsWith("https://api.resend.com")) {
        sent.push(JSON.parse(String(init?.body)));
        return new Response("{}");
      }
      return real(input, init);
    });
    const { GET: cron } = await import("@/app/api/cron/weekly-review/route");
    const call = () => cron(new NextRequest("http://x.test/", { headers: { authorization: "Bearer cron-secret" } }));
    expect((await call()).status).toBe(200);
    await call();
    const mine = sent.filter((m) => m.text.includes("Hi Ada"));
    expect(mine).toHaveLength(1);
    expect(mine[0]!.text).toContain("Parcel tracker: 0 of 3 milestones done.");

    const link = mine[0]!.headers["List-Unsubscribe"]!.slice(1, -1);
    const { GET, POST } = await import("@/app/api/unsubscribe/route");
    expect((await GET(new NextRequest(link))).status).toBe(200);
    expect(await optedIn()).toBe(true);
    const forged = link.replace(/t=./, "t=_");
    expect((await POST(new NextRequest(forged, { method: "POST" }))).status).toBe(400);
    expect(await optedIn()).toBe(true);
    expect((await POST(new NextRequest(link, { method: "POST" }))).status).toBe(200);
    expect(await optedIn()).toBe(false);
  });
});
