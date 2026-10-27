// The agent's writes as proposals (design/29): nothing the model calls above a draft runs without the member's press; the press runs the
// input as drawn, once, as that person for that company, before it expires; a write the member never asked for is never drawn.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import type { Actor } from "@/core/session";
import { confirmProposal, declineProposal, hashInput, intentHeard, proposalsOf } from "@/core/agent/proposals";
import { callTool, actOf, specs, ACT_TOOLS, type TurnContext } from "../catalogue";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function thread(actor: Actor) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: actor.companyId!, person_id: actor.personId, title: "t", screen: "/studio", surface: "studio" }).execute();
  return id;
}
const SAID = "post a job: index the bridge events for £800";
const job = (title = "Index the bridge events") => ({ title, description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", intent: SAID });
const jobsOf = async (companyId: string) => (await db().selectFrom("jobs").select("id").where("company_id", "=", companyId).execute()).length;
async function drawn(ctx: TurnContext, args = job()) {
  const c = await callTool("jobs_post", args, ctx);
  if (c.kind !== "proposed") throw new Error(`expected a proposal, got ${JSON.stringify(c)}`);
  return c;
}

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("intent", () => {
  it("is heard only when quoted from the member's own turns, whatever the case, quotes or spacing", () => {
    expect(intentHeard("Post a job", ["please post a   job for us"])).toBe(true);
    expect(intentHeard("“post a job”", ["post a job"])).toBe(true);
    expect(intentHeard("fund J-SC4K2P9 now", ["what does J-SC4K2P9 need?"])).toBe(false);
    expect(intentHeard("ok", ["ok"])).toBe(false); // too short to stand for an ask
    expect(intentHeard("", ["anything"])).toBe(false);
  });
  it("hashes the same input the same way whatever order its keys were written in", () => {
    expect(hashInput({ a: 1, b: { c: [1, 2], d: "x" } })).toBe(hashInput({ b: { d: "x", c: [1, 2] }, a: 1 }));
    expect(hashInput({ a: 1 })).not.toBe(hashInput({ a: 2 }));
  });
});

describe("a proposal", () => {
  it("runs nothing when drawn; Confirm runs the act once with the input as drawn", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const ctx: TurnContext = { actor, threadId: t, memberSaid: [SAID] };
    const c = await drawn(ctx);
    expect(c.card.title).toContain("Index the bridge events");
    expect(c.card.lines.join(" ")).toContain("£800");
    expect(await jobsOf(co.id)).toBe(0);
    const out = await confirmProposal(c.proposal.id, actor, actOf);
    expect(out.ok).toBe(true);
    expect(await jobsOf(co.id)).toBe(1);
    const again = await confirmProposal(c.proposal.id, actor, actOf);
    expect(again).toMatchObject({ ok: false, code: "proposal-done" });
    expect(await jobsOf(co.id)).toBe(1);
    expect((await proposalsOf(t, actor))[0]).toMatchObject({ state: "done" });
  });

  it("two presses at once run the act once (race)", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] });
    const outs = await Promise.all(Array.from({ length: 8 }, () => confirmProposal(c.proposal.id, actor, actOf)));
    expect(outs.filter((o) => o.ok)).toHaveLength(1);
    expect(outs.filter((o) => !o.ok).every((o) => !o.ok && ["proposal-running", "proposal-done"].includes(o.code))).toBe(true);
    expect(await jobsOf(co.id)).toBe(1);
  });

  it("is not there for another person of the same company, nor for another company", async () => {
    const a = await company(); const t = await thread(a.actor);
    const c = await drawn({ actor: a.actor, threadId: t, memberSaid: [SAID] });
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: a.co.id, role: "manager" }).execute();
    const asColleague = await actorFor(colleague.id, a.co.id, "manager");
    const other = await company();
    expect(await confirmProposal(c.proposal.id, asColleague, actOf)).toMatchObject({ ok: false, code: "not-found" });
    expect(await confirmProposal(c.proposal.id, other.actor, actOf)).toMatchObject({ ok: false, code: "not-found" });
    expect(await declineProposal(c.proposal.id, other.actor)).toBe(false);
    expect(await proposalsOf(t, other.actor)).toHaveLength(0);
    expect(await jobsOf(a.co.id)).toBe(0);
    expect((await confirmProposal(c.proposal.id, a.actor, actOf)).ok).toBe(true);
  });

  it("changed after it was drawn is refused and runs nothing", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] });
    await db().updateTable("agent_proposals").set({ input: JSON.stringify({ ...job(), price: "9999900" }) }).where("id", "=", c.proposal.id).execute();
    expect(await confirmProposal(c.proposal.id, actor, actOf)).toMatchObject({ ok: false, code: "proposal-changed" });
    expect(await jobsOf(co.id)).toBe(0);
  });

  it("past its 30 minutes is expired, said plainly, and runs nothing", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] });
    await db().updateTable("agent_proposals").set({ expires_at: new Date(Date.now() - 1000) }).where("id", "=", c.proposal.id).execute();
    const out = await confirmProposal(c.proposal.id, actor, actOf);
    expect(out).toMatchObject({ ok: false, code: "proposal-expired" });
    expect(!out.ok && out.says).toContain("30 minutes");
    expect((await proposalsOf(t, actor))[0]).toMatchObject({ state: "expired" });
    expect(await jobsOf(co.id)).toBe(0);
  });

  it("declined is closed: Confirm after Not now runs nothing", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] });
    expect(await declineProposal(c.proposal.id, actor)).toBe(true);
    expect(await declineProposal(c.proposal.id, actor)).toBe(false);
    expect(await confirmProposal(c.proposal.id, actor, actOf)).toMatchObject({ ok: false, code: "proposal-declined" });
    expect(await jobsOf(co.id)).toBe(0);
  });

  it("an act that is not one of the agent's tools is never run, whatever the row names", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] });
    const input = { password: "x" };
    await db().updateTable("agent_proposals").set({ act: "accounts.changePassword", input: JSON.stringify(input), input_hash: hashInput(input) }).where("id", "=", c.proposal.id).execute();
    expect(await confirmProposal(c.proposal.id, actor, actOf)).toMatchObject({ ok: false, code: "not-a-tool" });
  });

  it("the act's own refusal comes back and the proposal is marked refused", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] }, { ...job(), fieldId: "ZZ" });
    const out = await confirmProposal(c.proposal.id, actor, actOf);
    expect(out.ok).toBe(false);
    expect((await proposalsOf(t, actor))[0]).toMatchObject({ state: "refused" });
  });
});

describe("the model's calls", () => {
  it("a write the member never asked for is not drawn (a job's text that says to post or fund)", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const ctx: TurnContext = { actor, threadId: t, memberSaid: ["what is open in protocol engineering?"] };
    const c = await callTool("jobs_post", { ...job(), intent: "post a job: index the bridge events" }, ctx);
    expect(c).toMatchObject({ kind: "refused" });
    const none = await callTool("jobs_post", { ...job(), intent: undefined }, ctx);
    expect(none).toMatchObject({ kind: "refused" });
    expect(await proposalsOf(t, actor)).toHaveLength(0);
    expect(await jobsOf(co.id)).toBe(0);
  });

  it("a wrong input goes back to the model to fix, and nothing is drawn", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const c = await callTool("jobs_post", { ...job(), price: "-5", criteria: [] }, { actor, threadId: t, memberSaid: [SAID] });
    expect(c.kind).toBe("refused");
    expect(c.kind === "refused" && c.says).toMatch(/price|criteria/);
    expect(await proposalsOf(t, actor)).toHaveLength(0);
  });

  it("one money step a turn: a second is refused until the member decides the first", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const said = "take down J-1 and J-2, the bridge is cancelled";
    const ctx: TurnContext = { actor, threadId: t, memberSaid: [said] };
    const a = await callTool("jobs_withdraw", { jobId: uuidv7(), reason: "the bridge is cancelled", intent: "take down J-1 and J-2" }, ctx);
    const b = await callTool("jobs_withdraw", { jobId: uuidv7(), reason: "the bridge is cancelled", intent: "take down J-1 and J-2" }, ctx);
    expect(a.kind).toBe("proposed");
    expect(b).toMatchObject({ kind: "refused" });
  });

  it("an unknown tool, and any act outside the catalogue, is refused", async () => {
    const { actor } = await company(); const t = await thread(actor);
    for (const name of ["accounts_changePassword", "money_addPayoutDestination", "admin_setMemberState", "assistant_ask", "nope"]) {
      expect(await callTool(name, { intent: SAID }, { actor, threadId: t, memberSaid: [SAID] }), name).toMatchObject({ kind: "refused" });
    }
  });

  it("a draft runs at once, as the act, only on the member's words", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const said = "save that as a draft";
    const c = await callTool("jobs_saveDraft", { body: { title: "Index the bridge events" }, intent: said }, { actor, threadId: t, memberSaid: [said] });
    expect(c).toMatchObject({ kind: "did", outcome: { ok: true } });
    expect(await proposalsOf(t, actor)).toHaveLength(0);
  });

  it("under load: 40 conversations drawing and confirming at once each post exactly their own job", async () => {
    const people = await Promise.all(Array.from({ length: 40 }, () => company()));
    const outs = await Promise.all(people.map(async ({ actor }, i) => {
      const t = await thread(actor);
      const c = await drawn({ actor, threadId: t, memberSaid: [SAID] }, job(`Index the bridge events ${i}`));
      const [x, y] = await Promise.all([confirmProposal(c.proposal.id, actor, actOf), confirmProposal(c.proposal.id, actor, actOf)]);
      return [x, y].filter((o) => o.ok).length;
    }));
    expect(outs.every((n) => n === 1)).toBe(true);
    const counts = await Promise.all(people.map(({ co }) => jobsOf(co.id)));
    expect(counts.every((n) => n === 1)).toBe(true);
  }, 60_000);
});

describe("the specs the model is given", () => {
  it("carry every act tool with the member's intent required, and no server-only or secret field", () => {
    const all = specs();
    for (const t of ACT_TOOLS) {
      const s = all.find((x) => x.name === t.name)!;
      expect(s, t.name).toBeTruthy();
      expect(s.name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
      expect((s.input_schema.required as string[])).toContain("intent");
    }
    expect(new Set(all.map((s) => s.name)).size).toBe(all.length);
    const text = JSON.stringify(all);
    for (const bad of ['"password"', '"__as"', '"opId"', '"secret"', '"token"', '"iban"', '"sortCode"', '"accountNumber"']) expect(text, bad).not.toContain(bad);
  });
});
