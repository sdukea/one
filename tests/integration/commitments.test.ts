import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin, commit, commitmentArgs, finishAll, milestones, newUser, removeUsers, shipArgs } from "./helpers";

afterAll(removeUsers);

describe("one active commitment", () => {
  it("creates a commitment with ordered milestones", async () => {
    const user = await newUser();
    const id = await commit(user);
    expect((await milestones(user, id)).map((m) => m.title)).toEqual(["Schema", "API", "Deploy"]);
  });

  it("rejects a second active commitment", async () => {
    const user = await newUser();
    await commit(user);
    const second = await user.db.rpc("create_commitment", commitmentArgs());
    expect(second.error?.code).toBe("ONE01");
  });

  it("lets exactly one of ten simultaneous requests win", async () => {
    const user = await newUser();
    const results = await Promise.all(Array.from({ length: 10 }, () => user.db.rpc("create_commitment", commitmentArgs())));
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    expect(results.filter((r) => r.error?.code === "ONE01")).toHaveLength(9);
    const { data } = await user.db.from("commitments").select("id").eq("status", "active");
    expect(data).toHaveLength(1);
    // Losers must leave nothing behind.
    const { count } = await user.db.from("milestones").select("*", { count: "exact", head: true });
    expect(count).toBe(3);
  });

  it("treats concurrent retries with the same id as one creation", async () => {
    const user = await newUser();
    const args = commitmentArgs();
    const results = await Promise.all(Array.from({ length: 5 }, () => user.db.rpc("create_commitment", args)));
    expect(results.map((r) => r.data)).toEqual(Array(5).fill(args.p_id));
    expect(await milestones(user, args.p_id)).toHaveLength(3);
  });

  it("holds even against the service role writing directly", async () => {
    const user = await newUser();
    await commit(user);
    const row = { user_id: user.id, title: "x", reason: "x", definition_of_done: "x", original_definition_of_done: "x", target_date: "2030-01-01" };
    const { error } = await admin.from("commitments").insert(row);
    expect(error?.code).toBe("23505");
  });

  it("rejects a commitment with no milestones or no definition of done", async () => {
    const user = await newUser();
    expect((await user.db.rpc("create_commitment", commitmentArgs({ p_milestones: [] }))).error?.code).toBe("ONE05");
    expect((await user.db.rpc("create_commitment", commitmentArgs({ p_definition_of_done: "  " }))).error?.code).toBe("23514");
    const { data } = await user.db.from("commitments").select("id");
    expect(data).toEqual([]);
  });
});

describe("milestones", () => {
  it("keeps the first completion time when completed twice", async () => {
    const user = await newUser();
    const id = await commit(user);
    const [first] = await milestones(user, id);
    await user.db.rpc("set_milestone_done", { p_milestone_id: first!.id, p_done: true });
    const before = (await milestones(user, id))[0]!.completed_at;
    await user.db.rpc("set_milestone_done", { p_milestone_id: first!.id, p_done: true });
    expect((await milestones(user, id))[0]!.completed_at).toBe(before);
    await user.db.rpc("set_milestone_done", { p_milestone_id: first!.id, p_done: false });
    expect((await milestones(user, id))[0]!.completed_at).toBeNull();
  });

  it("gives simultaneous additions distinct positions", async () => {
    const user = await newUser();
    const id = await commit(user);
    const added = await Promise.all(
      ["a", "b", "c", "d"].map((t) => user.db.rpc("add_milestone", { p_commitment_id: id, p_title: t })),
    );
    expect(added.every((r) => !r.error)).toBe(true);
    expect((await milestones(user, id)).map((m) => m.position)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("reorders, and refuses a list that does not match", async () => {
    const user = await newUser();
    const id = await commit(user);
    const ids = (await milestones(user, id)).map((m) => m.id);
    const reversed = [...ids].reverse();
    expect((await user.db.rpc("reorder_milestones", { p_commitment_id: id, p_ids: reversed })).error).toBeNull();
    expect((await milestones(user, id)).map((m) => m.id)).toEqual(reversed);
    for (const bad of [ids.slice(1), [ids[0]!, ids[0]!, ids[1]!], [...ids, randomUUID()]]) {
      expect((await user.db.rpc("reorder_milestones", { p_commitment_id: id, p_ids: bad })).error?.code).toBe("ONE05");
    }
  });

  it("logs progress and moves the next step in one transaction", async () => {
    const user = await newUser();
    const id = await commit(user);
    await user.db.rpc("log_progress", { p_commitment_id: id, p_worked_on: "API", p_accomplished: "", p_next_step: "Add auth", p_blocker: "" });
    const { data } = await user.db.from("commitments").select("next_step").single();
    expect(data?.next_step).toBe("Add auth");
    const empty = await user.db.rpc("log_progress", { p_commitment_id: id, p_worked_on: " ", p_accomplished: "", p_next_step: "", p_blocker: "" });
    expect(empty.error?.code).toBe("23514");
  });
});

describe("shipping", () => {
  it("refuses while milestones remain", async () => {
    const user = await newUser();
    const id = await commit(user);
    expect((await user.db.rpc("ship_commitment", shipArgs(id))).error?.code).toBe("ONE04");
  });

  it("refuses when every milestone was deleted", async () => {
    const user = await newUser();
    const id = await commit(user);
    await user.db.from("milestones").delete().eq("commitment_id", id);
    expect((await user.db.rpc("ship_commitment", shipArgs(id))).error?.code).toBe("ONE04");
  });

  it("ships once under concurrent requests and frees the slot", async () => {
    const user = await newUser();
    const id = await commit(user);
    await finishAll(user, id);
    const results = await Promise.all([1, 2, 3, 4].map(() => user.db.rpc("ship_commitment", shipArgs(id))));
    expect(new Set(results.map((r) => r.data)).size).toBe(1);
    const { data } = await user.db.from("shipping_records").select("*");
    expect(data).toHaveLength(1);
    expect(data![0]).toMatchObject({ milestones_total: 3, is_public: false, repository_url: null });
    await expect(commit(user)).resolves.toBeTruthy();
  });

  it("never ships with an open milestone when reopening races shipping", async () => {
    const user = await newUser();
    const id = await commit(user);
    await finishAll(user, id);
    const [m] = await milestones(user, id);
    await Promise.all([
      user.db.rpc("ship_commitment", shipArgs(id)),
      user.db.rpc("set_milestone_done", { p_milestone_id: m!.id, p_done: false }),
    ]);
    const { data: c } = await user.db.from("commitments").select("status").eq("id", id).single();
    const open = (await milestones(user, id)).filter((x) => !x.completed_at).length;
    expect([c?.status, open]).toEqual(c?.status === "shipped" ? ["shipped", 0] : ["active", 1]);
  });

  it("freezes milestones after shipping", async () => {
    const user = await newUser();
    const id = await commit(user);
    await finishAll(user, id);
    await user.db.rpc("ship_commitment", shipArgs(id));
    const [m] = await milestones(user, id);
    expect((await user.db.from("milestones").update({ title: "rewritten" }).eq("id", m!.id)).error?.code).toBe("ONE02");
    expect((await user.db.from("milestones").delete().eq("id", m!.id)).error?.code).toBe("ONE02");
  });

  it("rejects javascript: links", async () => {
    const user = await newUser();
    const id = await commit(user);
    await finishAll(user, id);
    const r = await user.db.rpc("ship_commitment", { ...shipArgs(id), p_deployment_url: "javascript:alert(1)" });
    expect(r.error?.code).toBe("23514");
  });
});

describe("leaving", () => {
  const leave = (id: string, outcome: "paused" | "abandoned") => ({
    p_commitment_id: id, p_outcome: outcome, p_reason: "stuck" as const, p_explanation: "x", p_reflection: "y",
  });

  it("records the reason and progress, then frees the slot", async () => {
    const user = await newUser();
    const id = await commit(user);
    const [m] = await milestones(user, id);
    await user.db.rpc("set_milestone_done", { p_milestone_id: m!.id, p_done: true });
    expect((await user.db.rpc("leave_commitment", leave(id, "abandoned"))).error).toBeNull();
    const { data } = await user.db.from("commitment_reflections").select("*").single();
    expect(data).toMatchObject({ kind: "abandoned", reason: "stuck", milestones_done: 1, milestones_total: 3 });
    await commit(user);
  });

  it("requires a reason", async () => {
    const user = await newUser();
    const id = await commit(user);
    const r = await user.db.rpc("leave_commitment", { ...leave(id, "abandoned"), p_reason: null as never });
    expect(r.error?.code).toBe("23514");
    const { data } = await user.db.from("commitments").select("status").single();
    expect(data?.status).toBe("active");
  });

  it("cannot be used to fake a shipped status", async () => {
    const user = await newUser();
    const id = await commit(user);
    const r = await user.db.rpc("leave_commitment", { ...leave(id, "abandoned"), p_outcome: "shipped" });
    expect(r.error?.code).toBe("ONE05");
  });

  it("resumes a paused project only when nothing else is active", async () => {
    const user = await newUser();
    const first = await commit(user);
    await user.db.rpc("leave_commitment", leave(first, "paused"));
    const second = await commit(user);
    expect((await user.db.rpc("resume_commitment", { p_commitment_id: first })).error?.code).toBe("ONE01");
    await user.db.rpc("leave_commitment", leave(second, "abandoned"));
    expect((await user.db.rpc("resume_commitment", { p_commitment_id: second })).error?.code).toBe("ONE05");
    expect((await user.db.rpc("resume_commitment", { p_commitment_id: first })).error).toBeNull();
  });

  it("records staying without changing status", async () => {
    const user = await newUser();
    const id = await commit(user);
    await user.db.rpc("sleep_on_leaving", { p_commitment_id: id });
    await user.db.rpc("stay_with_commitment", { p_commitment_id: id, p_reason: "lost_interest", p_explanation: "" });
    const { data } = await user.db.from("commitments").select("status, leave_considered_at").single();
    expect(data).toEqual({ status: "active", leave_considered_at: null });
  });
});
