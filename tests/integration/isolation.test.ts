import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anonymous, commit, commitmentArgs, finishAll, milestones, newUser, removeUsers, shipArgs, type TestUser } from "./helpers";

let ada: TestUser;
let mallory: TestUser;
let commitmentId: string;
let shipmentId: string;

beforeAll(async () => {
  [ada, mallory] = await Promise.all([newUser(), newUser()]);
  const shipped = await commit(ada);
  await finishAll(ada, shipped);
  shipmentId = (await ada.db.rpc("ship_commitment", shipArgs(shipped))).data!;
  commitmentId = await commit(ada);
  await ada.db.from("ideas").insert({ title: "Secret idea" });
  await ada.db.rpc("log_progress", { p_commitment_id: commitmentId, p_worked_on: "w", p_accomplished: "", p_next_step: "", p_blocker: "" });
  await ada.db.rpc("save_weekly_review", { p_accomplished: "", p_slowed_by: "", p_meaningful: "yes", p_tempted: false, p_next_focus: "ship" });
  await admin.from("github_connections").insert({ user_id: ada.id, login: "ada", token_ciphertext: "sealed" });
});
afterAll(removeUsers);

const owned = ["profiles", "commitments", "milestones", "ideas", "progress_entries", "commitment_reflections", "shipping_records", "weekly_reviews"] as const;

describe("cross-user access", () => {
  it.each(owned)("hides Ada's %s from Mallory and from signed-out visitors", async (table) => {
    const own = await ada.db.from(table).select("*");
    expect(own.data?.length).toBeGreaterThan(0);
    const theirs = await mallory.db.from(table).select("*").eq((table === "profiles" ? "id" : "user_id") as "id", ada.id);
    expect(theirs.data).toEqual([]);
    expect((await anonymous().from(table).select("*")).error?.code).toBe("42501");
  });

  it("does not let Mallory change or delete Ada's rows", async () => {
    await mallory.db.from("ideas").update({ title: "hacked" }).eq("user_id", ada.id);
    await mallory.db.from("ideas").delete().eq("user_id", ada.id);
    await mallory.db.from("milestones").delete().eq("user_id", ada.id);
    await mallory.db.from("commitments").update({ title: "hacked" }).eq("user_id", ada.id);
    expect((await ada.db.from("ideas").select("title").single()).data?.title).toBe("Secret idea");
    expect(await milestones(ada, commitmentId)).toHaveLength(3);
    expect((await ada.db.from("commitments").select("title").eq("id", commitmentId).single()).data?.title).toBe("Parcel tracker");
  });

  it("answers 'not found' to every function aimed at someone else's project", async () => {
    const [m] = await milestones(ada, commitmentId);
    const p_commitment_id = commitmentId;
    const results = await Promise.all([
      mallory.db.rpc("ship_commitment", shipArgs(commitmentId)),
      mallory.db.rpc("leave_commitment", { p_commitment_id, p_outcome: "abandoned", p_reason: "other", p_explanation: "", p_reflection: "" }),
      mallory.db.rpc("add_milestone", { p_commitment_id, p_title: "x" }),
      mallory.db.rpc("reorder_milestones", { p_commitment_id, p_ids: [m!.id] }),
      mallory.db.rpc("set_milestone_done", { p_milestone_id: m!.id, p_done: true }),
      mallory.db.rpc("log_progress", { p_commitment_id, p_worked_on: "x", p_accomplished: "", p_next_step: "", p_blocker: "" }),
      mallory.db.rpc("resume_commitment", { p_commitment_id }),
      mallory.db.rpc("stay_with_commitment", { p_commitment_id }),
      mallory.db.rpc("sleep_on_leaving", { p_commitment_id }),
    ]);
    expect(results.map((r) => r.error?.code)).toEqual(Array(9).fill("ONE03"));
  });

  it("does not let Mallory promote Ada's idea or reuse her commitment id", async () => {
    const { data: idea } = await ada.db.from("ideas").select("id").single();
    expect((await mallory.db.rpc("create_commitment", commitmentArgs({ p_idea_id: idea!.id }))).error?.code).toBe("ONE03");
    expect((await mallory.db.rpc("create_commitment", commitmentArgs({ p_id: commitmentId }))).error).not.toBeNull();
    expect((await mallory.db.from("commitments").select("id")).data).toEqual([]);
  });
});

describe("privileges on your own rows", () => {
  it("cannot set status, reason or ownership directly", async () => {
    for (const patch of [{ status: "shipped" as const }, { reason: "rewritten" }, { user_id: mallory.id }]) {
      expect((await ada.db.from("commitments").update(patch).eq("id", commitmentId)).error?.code).toBe("42501");
    }
  });

  it("cannot insert commitments, shipping records or someone else's idea", async () => {
    const c = { title: "x", reason: "x", definition_of_done: "x", original_definition_of_done: "x", target_date: "2030-01-01", user_id: ada.id };
    expect((await ada.db.from("commitments").insert(c)).error?.code).toBe("42501");
    expect((await mallory.db.from("ideas").insert({ title: "planted", user_id: ada.id })).error?.code).toBe("42501");
    const s = { user_id: ada.id, commitment_id: commitmentId, title: "fake", description: "", definition_of_done: "x", milestones_total: 1, accomplished: "x", started_at: new Date().toISOString() };
    expect((await ada.db.from("shipping_records").insert(s)).error?.code).toBe("42501");
  });

  it("cannot backdate a milestone, or mark itself internal", async () => {
    expect((await ada.db.from("milestones").update({ completed_at: "2020-01-01" }).eq("commitment_id", commitmentId)).error?.code).toBe("42501");
    expect((await ada.db.from("profiles").update({ is_internal: true }).eq("id", ada.id)).error?.code).toBe("42501");
  });

  it("cannot read its own encrypted GitHub token", async () => {
    expect((await ada.db.from("github_connections").select("login").single()).data?.login).toBe("ada");
    expect((await ada.db.from("github_connections").select("token_ciphertext")).error?.code).toBe("42501");
  });

  it("cannot call service-only functions", async () => {
    const results = await Promise.all([
      ada.db.rpc("product_metrics"),
      ada.db.rpc("claim_weekly_emails", { p_limit: 1 }),
      ada.db.rpc("check_rate_limit", { p_key: "x", p_max: 1, p_window_seconds: 1 }),
      anonymous().rpc("create_commitment", commitmentArgs()),
    ]);
    expect(results.map((r) => r.error?.code)).toEqual(Array(4).fill("42501"));
  });
});

describe("public cards", () => {
  it("stay private until published, then reveal only what was chosen", async () => {
    const { data: row } = await ada.db.from("shipping_records").select("public_slug, started_at").eq("id", shipmentId).single();
    const read = async () => (await anonymous().rpc("get_public_shipment", { p_slug: row!.public_slug })).data;
    expect(await read()).toEqual([]);

    await ada.db.from("shipping_records").update({ is_public: true }).eq("id", shipmentId);
    const [card] = (await read())!;
    expect(card).toMatchObject({ title: "Parcel tracker", description: null, deployment_url: null, repository_url: null });
    // The picture is drawn from this value, so both pages must get it in the same form.
    expect(card!.started_at).toBe(row!.started_at);
    expect(Object.keys(card!)).not.toContain("learned");

    await ada.db.from("shipping_records").update({ show_links: true, show_description: true }).eq("id", shipmentId);
    expect((await read())![0]).toMatchObject({ description: "Tracks parcels", deployment_url: "https://parcel.example.com" });

    await mallory.db.from("shipping_records").update({ is_public: false }).eq("id", shipmentId);
    expect(await read()).toHaveLength(1);
    await ada.db.from("shipping_records").update({ is_public: false }).eq("id", shipmentId);
    expect(await read()).toEqual([]);
  });
});

describe("operations", () => {
  it("counts rate limits atomically", async () => {
    const key = `test:${randomUUID()}`;
    const hits = await Promise.all(Array.from({ length: 8 }, () => admin.rpc("check_rate_limit", { p_key: key, p_max: 5, p_window_seconds: 3600 })));
    expect(hits.filter((h) => h.data === true)).toHaveLength(5);
  });

  it("attributes an invitation once and never to yourself", async () => {
    const { data: me } = await ada.db.from("profiles").select("invite_code").single();
    await ada.db.rpc("claim_invitation", { p_code: me!.invite_code });
    expect((await ada.db.from("invitations").select("*")).data).toEqual([]);
    await mallory.db.rpc("claim_invitation", { p_code: me!.invite_code });
    await mallory.db.rpc("claim_invitation", { p_code: me!.invite_code });
    expect((await ada.db.from("invitations").select("*")).data).toHaveLength(1);
  });

  it("claims each weekly email once", async () => {
    await ada.db.from("profiles").update({ weekly_email_opt_in: true }).eq("id", ada.id);
    const runs = await Promise.all([1, 2, 3].map(() => admin.rpc("claim_weekly_emails", { p_limit: 100 })));
    const mine = runs.flatMap((r) => r.data ?? []).filter((r) => r.user_id === ada.id);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ project: "Parcel tracker", done: 0, total: 3 });
  });

  it("counts this week's work in the review snapshot", async () => {
    const { data } = await ada.db.from("weekly_reviews").select("stats").single();
    expect(data?.stats).toMatchObject({ milestones: 3, entries: 1, ideas: 1, shipped: 1 });
  });

  it("excludes internal accounts from metrics", async () => {
    const read = async () => (await admin.rpc("product_metrics")).data as Record<string, number>;
    const before = await read();
    const temp = await newUser();
    await commit(temp);
    expect(await read()).toMatchObject({ signups: before.signups! + 1, committed: before.committed! + 1 });
    await admin.from("profiles").update({ is_internal: true }).eq("id", temp.id);
    expect(await read()).toEqual(before);
  });

  it("removes everything when an account is deleted", async () => {
    const temp = await newUser();
    const id = await commit(temp);
    await finishAll(temp, id);
    await temp.db.rpc("ship_commitment", shipArgs(id));
    expect((await admin.auth.admin.deleteUser(temp.id)).error).toBeNull();
    for (const table of ["commitments", "milestones", "shipping_records", "commitment_reflections"] as const) {
      expect((await admin.from(table).select("*").eq("user_id", temp.id)).data).toEqual([]);
    }
  });
});
