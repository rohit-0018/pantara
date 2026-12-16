// The agent's writes as proposals (design/29): nothing the model calls above a draft runs without the member's press; the press runs the
// input as drawn, once, as that person for that company, before it expires; a write the member never asked for is never drawn.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import type { Actor } from "@/core/session";
import { confirmProposal, declineProposal, hashInput, intentHeard, proposalsOf } from "@/core/agent/proposals";
import { cardsAfter } from "../cards";
import { say } from "../acts/say";
import { callTool, actOf, specs, ACT_TOOLS, licensedField, type TurnContext } from "../catalogue";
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
const job = (title = "Index the bridge events") => ({ title, description: "Subgraph plus a dashboard.", fieldId: "PR", price: "800", currency: "GBP", criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", intent: SAID });
const jobsOf = async (companyId: string) => (await db().selectFrom("jobs").select("id").where("company_id", "=", companyId).execute()).length;
async function drawn(ctx: TurnContext, args = job()) {
  const c = await callTool("jobs_post", args, ctx);
  if (c.kind !== "proposed") throw new Error(`expected a proposal, got ${JSON.stringify(c)}`);
  return c;
}

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("a card left waiting", () => {
  it("is passed over when the member says something else: its button acts on nothing", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const c = await drawn({ actor, threadId: t, memberSaid: [SAID] });
    expect((await say({ threadId: t, message: "actually, change the deadline first" }, { actor, opId: null })).ok).toBe(true);
    expect(await confirmProposal(c.proposal.id, actor, actOf)).toMatchObject({ ok: false, code: "proposal-declined" });
    expect(await jobsOf(co.id)).toBe(0);
  });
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
    const all = [...specs(), ...specs(true)];
    for (const t of ACT_TOOLS) {
      const s = all.find((x) => x.name === t.name)!;
      expect(s, t.name).toBeTruthy();
      expect(s.name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
      expect((s.input_schema.required as string[])).toContain("intent");
    }
    expect(new Set(specs().map((s) => s.name)).size).toBe(specs().length);
    const text = JSON.stringify(all);
    for (const bad of ['"password"', '"__as"', '"opId"', '"secret"', '"token"', '"iban"', '"sortCode"', '"accountNumber"']) expect(text, bad).not.toContain(bad);
  });
});

describe("reads that the screen draws as cards", () => {
  it("studio_plan with seqs returns just those rows as plan cards; a long plan without seqs returns none", async () => {
    const { p, co, actor } = await company();
    const row = (seq: number, dependsOn: number[]) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price: seq === 1 ? "50000" : null, currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn, phase: "build" });
    const id = uuidv7();
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Ship", state: "draft", rows: JSON.stringify([row(1, []), row(2, [1]), row(3, [1]), row(4, [2])]) }).execute();
    const ctx: TurnContext = { actor, threadId: await thread(actor), memberSaid: [] };
    const one = await callTool("studio_plan", { planId: id, seqs: [2] }, ctx);
    if (one.kind !== "read") throw new Error("expected a read");
    expect(one.result.plan).toHaveLength(1);
    expect(one.result.plan![0]).toMatchObject({ seq: 2, price: null, fieldName: "Protocol Engineering", after: [{ seq: 1, title: "Step 1" }], unlocks: [{ seq: 4 }] });
    expect(JSON.parse(one.result.text).rows).toHaveLength(1);
    const all = await callTool("studio_plan", { planId: id }, ctx);
    if (all.kind !== "read") throw new Error("expected a read");
    expect(all.result.plan).toBeUndefined();
    expect(JSON.parse(all.result.text).rows).toHaveLength(4);
  });
});

describe("a change to a posted job", () => {
  const edit = async (companyId: string, holder: string | null) => {
    const id = uuidv7();
    await db().insertInto("jobs").values({ id, code: `J-ED${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: companyId, title: "Old title", field_id: "PR", price: 50000n, currency: "GBP", state: holder ? "accepted" : "open", holder_company_id: holder, criteria: JSON.stringify([{ text: "Done" }]), posted_at: new Date() } as never).execute();
    return id;
  };
  it("is drawn with the job's own before values beside the new ones, and confirms as 'Update the live job'", async () => {
    const { co, actor } = await company(); const t = await thread(actor); const jobId = await edit(co.id, null);
    const said = "make the price 600 and rename it";
    const c = await callTool("jobs_edit", { jobId, price: "600", title: "New title", intent: said }, { actor, threadId: t, memberSaid: [said] });
    if (c.kind !== "proposed") throw new Error(JSON.stringify(c));
    expect(c.card.changes).toEqual([{ label: "Title", before: "Old title", after: "New title" }, { label: "Price", before: "£500", after: "£600" }]);
    expect(c.card).toMatchObject({ yes: "Update the live job", no: "Keep as is" });
    expect(c.card.job?.id).toBe(jobId);
  });
  it("is refused in plain words when somebody holds the job, and nothing is drawn", async () => {
    const { co, actor } = await company(); const other = await company(); const t = await thread(actor); const jobId = await edit(co.id, other.co.id);
    const said = "rename it";
    const c = await callTool("jobs_edit", { jobId, title: "New title", intent: said }, { actor, threadId: t, memberSaid: [said] });
    expect(c).toMatchObject({ kind: "refused", says: expect.stringContaining("Someone is working on this job, so it can't be changed") });
    expect(await db().selectFrom("jobs").select("title").where("id", "=", jobId).executeTakeFirstOrThrow()).toMatchObject({ title: "Old title" });
  });
  it("an edit that changes nothing is refused in plain words and draws no card", async () => {
    const { co, actor } = await company(); const t = await thread(actor); const jobId = await edit(co.id, null);
    const said = "keep the title Old title";
    const c = await callTool("jobs_edit", { jobId, title: "Old title", intent: said }, { actor, threadId: t, memberSaid: [said] });
    expect(c).toMatchObject({ kind: "refused", says: expect.stringContaining("Nothing would change") });
    expect(await proposalsOf(t, actor)).toHaveLength(0);
  });
  it("Confirm appends the updated job card; a job picked up meanwhile is refused in plain words with no card", async () => {
    const { co, actor } = await company(); const other = await company(); const t = await thread(actor);
    const after = (a: string, i: Record<string, unknown>, o: { ok: boolean; shows?: unknown }) => cardsAfter(a, i, o.ok ? o.shows : undefined, actor);
    const said = "rename it";
    const draw = async (jobId: string, title: string) => { const c = await callTool("jobs_edit", { jobId, title, intent: said }, { actor, threadId: t, memberSaid: [said] }); if (c.kind !== "proposed") throw new Error(JSON.stringify(c)); return c.proposal.id; };
    const a = await edit(co.id, null); const pa = await draw(a, "Fresh title");
    expect((await confirmProposal(pa, actor, actOf, after)).ok).toBe(true);
    const turns = await db().selectFrom("assistant_turns").select("parts").where("thread_id", "=", t).execute();
    expect(JSON.stringify(turns.map((x) => x.parts))).toContain('"name":"my_jobs"');
    expect(JSON.stringify(turns.map((x) => x.parts))).toContain("Fresh title");
    const b = await edit(co.id, null); const pb = await draw(b, "Too late");
    await db().updateTable("jobs").set({ holder_company_id: other.co.id, state: "accepted" }).where("id", "=", b).execute();
    const out = await confirmProposal(pb, actor, actOf, after);
    expect(out).toMatchObject({ ok: false, says: expect.stringContaining("Someone is working on this job, so it can't be changed") });
    const n = (await db().selectFrom("assistant_turns").select("parts").where("thread_id", "=", t).execute()).filter((x) => JSON.stringify(x.parts).includes('"name":"my_jobs"')).length;
    expect(n).toBe(1);
  });
});

describe("one Break this into jobs card at a time (2026-11-25: two waited side by side)", () => {
  const CUT = "break my restaurant in London into jobs";
  it("draws one per turn, and a newer card replaces the one still waiting", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const ctx: TurnContext = { actor, threadId: t, memberSaid: [CUT] };
    const args = { objective: "A sit-down restaurant in London", intent: CUT };
    const first = await callTool("studio_decompose", args, ctx);
    expect(first.kind).toBe("proposed");
    const again = await callTool("studio_decompose", args, ctx);
    expect(again).toMatchObject({ kind: "refused", says: expect.stringContaining("already drawn this turn") });

    const next = await callTool("studio_decompose", args, { actor, threadId: t, memberSaid: [CUT] }); // the next turn
    expect(next.kind).toBe("proposed");
    const states = Object.fromEntries((await db().selectFrom("agent_proposals").select(["id", "state"]).where("thread_id", "=", t).execute()).map((r) => [r.id, r.state]));
    if (first.kind !== "proposed" || next.kind !== "proposed") throw new Error("not drawn");
    expect(states[first.proposal.id]).toBe("expired");
    expect(states[next.proposal.id]).toBe("pending");
    expect(await confirmProposal(first.proposal.id, actor, actOf)).toMatchObject({ ok: false, says: expect.stringContaining("newer card replaced") });
  });
  it("never keeps a budget currency without a budget (QA 2026-12-12 #49)", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const c = await callTool("studio_decompose", { objective: "A sit-down restaurant in London", intent: CUT, budgetCurrency: "INR" }, { actor, threadId: t, memberSaid: [CUT] });
    if (c.kind !== "proposed") throw new Error("not drawn");
    const kept = await db().selectFrom("agent_proposals").select("input").where("id", "=", c.proposal.id).executeTakeFirstOrThrow();
    expect(kept.input).not.toHaveProperty("budgetCurrency");
  });
});

// @spec QA 15 Dec Q15-8 · a template is cut by name only when the member picked it or it was offered in this thread
describe("a template named on a cut", () => {
  const USE = "yes, use that template";
  const cut = async (offer: boolean, said = USE) => {
    const { actor } = await company(); const t = await thread(actor);
    if (offer) await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: t, role: "assistant", body: "(Offered the template)", parts: JSON.stringify([{ type: "template", label: "online-shop", title: "Start an online shop" }]) }).execute();
    const c = await callTool("studio_decompose", { objective: "Start an online shop", template: "online-shop", intent: said }, { actor, threadId: t, memberSaid: [said] });
    if (c.kind !== "proposed") throw new Error(`not drawn: ${JSON.stringify(c)}`);
    return (await db().selectFrom("agent_proposals").select("input").where("id", "=", c.proposal.id).executeTakeFirstOrThrow()).input as Record<string, unknown>;
  };
  it("offered as a card, then taken in words: the cut keeps the template", async () => {
    expect((await cut(true)).template).toBe("online-shop");
  });
  it("never offered: a label the model passes is dropped, so the goal is cut, not the template", async () => {
    expect(await cut(false)).not.toHaveProperty("template");
  });
  // @spec QA 16 Dec R-8 · design/45 T1: only words that take the offered template pick it; a decline or a plan asked for cuts the goal
  it("takes the template only when the member's words do, and never when they decline it", async () => {
    for (const said of ["I won't use that template", "I can't use that template", "Let me use my own template", "Use it for a shop in Leeds", "Yes, turn the whole thing into a project plan with jobs."])
      expect(await cut(true, said), said).not.toHaveProperty("template");
    for (const said of ["No changes, use that template", "Use that template, don't pick another", "yes, use that template"])
      expect((await cut(true, said)).template, said).toBe("online-shop");
  });
});

describe("a posting card's price and field", () => {
  // @spec QA 2026-12-14 #52 · prices in pounds once; FCA work in its licensed field
  it("reads the price as written and puts FCA work under Compliance, not Other work", async () => {
    const { actor } = await company(); const t = await thread(actor);
    const said = "post these as Market jobs: FCA authorisation for consumer credit broking";
    const c = await callTool("jobs_post", { ...job("FCA authorisation for consumer credit broking"), fieldId: "GN", price: 400, intent: said }, { actor, threadId: t, memberSaid: [said] });
    if (c.kind !== "proposed") throw new Error(JSON.stringify(c));
    expect(c.proposal.input).toMatchObject({ price: "40000", fieldId: "CM" });
    expect(c.card.lines[0]).toBe("£400 · field CM");
  });
  it("leaves other work in Other work", () => {
    expect(licensedField("GN", "AML supervision registration with the ICB")).toBe("GN");
    expect(licensedField("FE", "A site for an FCA-regulated firm")).toBe("FE");
    expect(licensedField("GN", "Logo for a solicitor's firm")).toBe("GN");
  });
  it("moves only the getting of an FCA authorisation, never work for a firm the FCA regulates", () => {
    for (const w of ["FCA authorisation for consumer credit broking", "Financial Conduct Authority permission for consumer credit", "Permission from the FCA to broker credit", "Get authorised by the FCA", "Description\nBecome FCA-registered as a small payment institution", "Apply to the FCA for authorisation", "Prepare the FCA application for consumer credit", "Applying with the Financial Conduct Authority"]) expect(licensedField("GN", w)).toBe("CM");
    for (const w of ["Bookkeeping for an FCA-regulated broker", "Bookkeeping for a broker authorised by the FCA", "Get registered for VAT", "Registered office address for the company", "A website that says we are FCA regulated", "Job application form for an FCA-regulated firm", "Apply the brand to the FCA-regulated broker's site"]) expect(licensedField("GN", w)).toBe("GN");
  });
});
