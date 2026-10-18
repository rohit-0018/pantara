import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests } from "@/core/ports/engine";
import { ask, statusLine } from "../acts/ask";
import type { Outcome } from "@/core/act";
import { threads, thread, quote } from "../queries";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

/** The whole answer: the thread's text (shows.text); the status line is only its first sentence (verify-CD D-SHOULD-7). A refusal's words are its says. */
const said = (o: Outcome) => (o.ok ? (o.shows as { text?: string } | undefined)?.text ?? o.says : o.says);
async function company(name = "Co") {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); await db().insertInto("credit_prices").values({ kind: "answer", credits: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price = "1000") {
  const j = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await accept({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}

describe("the assistant", () => {
  it("an empty record is refused, costs nothing and is recorded; an answer carries sources and is metered; threads are private; questions outside the shapes are refused by name", async () => {
    // @spec §The assistant · 1, 2, 4, 5, 10, 11, U1, U2, U4, U5, U6
    await fields();
    const me = await company("Me"); const other = await company("Other");
    expect((await quote(me.co.id)).balance).toBe(360); // the month's grant shows before the first question, not after it
    const empty = await ask({ question: "What have I delivered?" }, { actor: me.actor });
    expect(empty).toMatchObject({ ok: false, code: "cannot-answer" });
    if (!empty.ok) expect(empty.says).toContain("too thin");
    expect((await quote(me.co.id)).balance).toBe(360);
    expect(await threads(me.co.id, me.p.id)).toEqual([]);
    expect((await db().selectFrom("engine_calls").select("outcome").where("company_id", "=", me.co.id).execute())).toEqual([{ outcome: "refused" }]);

    await settle(other, me, "1000"); await settle(other, me, "2000");
    const a = await ask({ question: "What have I delivered so far?" }, { actor: me.actor });
    expect(a.ok).toBe(true);
    const { threadId, sources } = shows(a) as { threadId: string; sources: { table: string; href: string }[] };
    expect(sources.length).toBe(2);
    expect(sources[0]!.table).toBe("jobs");
    expect(said(a)).toContain("2 confirmed deliveries worth £30");
    expect(a.ok && a.says).toMatch(/^Answered: /); // the status line is one plain line; the answer is in the thread
    expect((await quote(me.co.id)).balance).toBe(359);
    const t = (await thread(threadId, me.co.id, me.p.id))!;
    expect(t.turns.map((u) => u.role)).toEqual(["member", "assistant"]);
    expect(t.turns[1]!.sources.length).toBe(2);
    expect(t.turns[1]!.credits).toBe(1);
    expect(await thread(threadId, other.co.id, other.p.id)).toBeNull();
    expect(await ask({ threadId, question: "And my score?" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    const s = await ask({ threadId, question: "Why is my score what it is?" }, { actor: me.actor });
    expect(s.ok).toBe(true); if (s.ok) expect(said(s)).toContain("delivery");
    expect((await thread(threadId, me.co.id, me.p.id))!.turns.length).toBe(4);
    const nope = await ask({ question: "Write me a poem about zebras" }, { actor: me.actor });
    expect(nope.ok).toBe(false); if (!nope.ok) expect(nope.says).toContain("I can answer about");
    const price = await ask({ question: "What does Protocol Engineering pay?" }, { actor: me.actor });
    expect(price.ok).toBe(false); if (!price.ok) expect(price.says).toContain("too few"); // two settled jobs: thin
    await settle(other, me, "3000");
    const p2 = await ask({ question: "What does Protocol Engineering pay?" }, { actor: me.actor });
    expect(p2.ok).toBe(true); if (p2.ok) expect(said(p2)).toContain("median of £20");
    const cmp = await ask({ question: `Compare @${me.co.handle} and @${other.co.handle}` }, { actor: me.actor });
    expect(cmp.ok).toBe(true); if (cmp.ok) expect(said(cmp)).toContain("2 confirmed deliveries".replace("2", "3"));
  });

  it("screen help: every screen has a guide; a question about the page is answered from it for free, by path or by name, and an unknown screen is refused", async () => {
    // @spec §The assistant · 1, 8 (help on every screen); SPEC §Every screen · 3 (a door to help)
    await fields();
    const me = await company("Helped");
    const { readdirSync, statSync } = await import("node:fs"); const { join } = await import("node:path");
    const pages: string[] = [];
    const walk = (dir: string, url: string) => { for (const e of readdirSync(dir)) { const f = join(dir, e); if (statSync(f).isDirectory()) walk(f, /^\(.*\)$/.test(e) ? url : `${url}/${e.replace(/^\[(\w+)\]$/, ":$1")}`); else if (e === "page.tsx") pages.push(url || "/"); } };
    walk(join(process.cwd(), "src/app"), "");
    const { guideFor } = await import("../guide");
    expect(pages.filter((p) => !guideFor(p.replace(/:\w+/g, "x")))).toEqual([]);
    const before = (await quote(me.co.id)).balance;
    const here = await ask({ question: "What can I do here?", screen: "/money" }, { actor: me.actor });
    expect(here.ok).toBe(true); if (here.ok) { expect(said(here)).toContain("Money:"); expect(said(here)).toContain("Fund a hold"); expect((here.shows as { sources: { href: string }[] }).sources[0]!.href).toBe("/money"); }
    expect((await quote(me.co.id)).balance).toBe(before); // help is free
    const job = await ask({ question: "how does this work", screen: "/jobs/J-PR2K3M9" }, { actor: me.actor });
    expect(job.ok).toBe(true); if (job.ok) expect(said(job)).toContain("Job:");
    const named = await ask({ question: "what is the inbox page for?" }, { actor: me.actor });
    expect(named.ok).toBe(true); if (named.ok) expect(said(named)).toContain("Inbox:");
    const nowhere = await ask({ question: "what can I do here" }, { actor: me.actor });
    expect(nowhere.ok).toBe(false); if (!nowhere.ok) expect(nowhere.says).toContain("Which screen");
    const unknown = await ask({ question: "what is the treasure page for" }, { actor: me.actor });
    expect(unknown.ok).toBe(false); if (!unknown.ok) expect(unknown.says).toContain("No screen answers");
    const calls = await db().selectFrom("engine_calls").select(["kind", "outcome"]).where("company_id", "=", me.co.id).orderBy("created_at").execute();
    expect(calls.map((c) => c.kind)).toEqual(["help", "help", "help", "answer", "help"]);
    const { threadId } = here.ok ? (here.shows as { threadId: string }) : { threadId: "" };
    const follow = await ask({ threadId, question: "and how does this work?" }, { actor: me.actor });
    expect(follow.ok).toBe(true); if (follow.ok) expect(said(follow)).toContain("Money:"); // the conversation remembers its screen
    expect((await thread(threadId, me.co.id, me.p.id))!.screen).toBe("/money");
  });

  it("plain words: what waits on me, one job by code or from its page, how do I do a task, earnings; a cut goes through the Studio act and costs the Studio's credits only", async () => {
    // @spec §The assistant · 1, 3 (decompose and post through the Studio's act), 5, 8
    await fields();
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("credit_prices").values({ kind: "decompose", credits: 4 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company("Poster"); const holder = await company("Holder");
    const nothing = await ask({ question: "what is waiting on me?" }, { actor: holder.actor });
    expect(nothing.ok).toBe(true); if (nothing.ok) expect(said(nothing)).toContain("Nothing waits on you");
    const j = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await accept({ jobId: j.jobId }, { actor: holder.actor });
    const waiting = await ask({ question: "What do I need to do?" }, { actor: holder.actor });
    expect(waiting.ok).toBe(true); if (waiting.ok) { expect(said(waiting)).toContain(`${j.code} "Index the bridge": deliver`); expect((waiting.shows as { sources: { href: string }[] }).sources[0]!.href).toBe(`/jobs/${j.code}`); }
    const byCode = await ask({ question: `what is happening on ${j.code}?` }, { actor: poster.actor });
    expect(byCode.ok).toBe(true); if (byCode.ok) { expect(said(byCode)).toContain("is Taken: you posted it, Holder holds it"); expect(said(byCode)).toContain("Next: wait for delivery"); }
    const fromPage = await ask({ question: "what happens next?", screen: `/jobs/${j.code}` }, { actor: holder.actor });
    expect(fromPage.ok).toBe(true); if (fromPage.ok) expect(said(fromPage)).toContain("Next: deliver, then mark it delivered");
    const unknownCode = await ask({ question: "status of J-ZZZZZZ" }, { actor: holder.actor });
    expect(unknownCode.ok).toBe(false); if (!unknownCode.ok) expect(unknownCode.says).toContain("No job J-ZZZZZZ");
    const before = (await quote(holder.co.id)).balance;
    const howTo = await ask({ question: "how do I post a job?" }, { actor: holder.actor });
    expect(howTo.ok).toBe(true); if (howTo.ok) { expect(said(howTo)).toContain("Post a job"); expect((howTo.shows as { sources: { href: string }[] }).sources[0]!.href).toBe("/jobs/new"); }
    const session = await ask({ question: "how can I end a session?" }, { actor: holder.actor });
    expect(session.ok).toBe(true); if (session.ok) expect(said(session)).toContain("Settings");
    const vouch = await ask({ question: "how do I vouch for a company?" }, { actor: holder.actor });
    expect(vouch.ok).toBe(true); if (vouch.ok) expect(said(vouch)).toMatch(/^Vouch[^:]*: on Record/); // the verb wins over a screen that merely mentions companies
    expect((await quote(holder.co.id)).balance).toBe(before); // how-to is help: free
    const earned = await ask({ question: "how much have I earned?" }, { actor: holder.actor });
    expect(earned.ok).toBe(false); if (!earned.ok) expect(earned.says).toContain("No confirmed deliveries");
    const cut = await ask({ question: "cut: a settlement layer taken to mainnet with an orderbook and a sequencer" }, { actor: poster.actor });
    expect(cut.ok).toBe(true);
    if (cut.ok) { expect(said(cut)).toMatch(/Cut into \d+ jobs/); const src = (cut.shows as { sources: { table: string; href: string }[] }).sources; expect(src[0]!.table).toBe("studio_plans"); expect(src[0]!.href).toMatch(/^\/studio\//); }
    expect((await quote(poster.co.id)).balance).toBe(360 - 1 - 4); // one for the job question, the Studio's four for the cut, nothing for the ask
    const kinds = (await db().selectFrom("engine_calls").select("kind").where("company_id", "=", poster.co.id).orderBy("created_at").execute()).map((c) => c.kind);
    expect(kinds).toEqual(["answer", "decompose", "cut"]);
    const vague = await ask({ question: "cut: too short" }, { actor: poster.actor });
    expect(vague.ok).toBe(false); if (!vague.ok) expect(vague.says).toContain("Say what you need in a sentence or two");
  });

  it("the engine is a port: a swapped adapter answers, and an answer with no sources is downgraded to a refusal", async () => {
    // design/09 §The port; SPEC §Assistant · U6
    await fields();
    const me = await company("Me");
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer() { return { outcome: "answered", text: "Trust me.", sources: [] }; } });
    try {
      const r = await ask({ question: "What am I owed?" }, { actor: me.actor });
      expect(r).toMatchObject({ ok: false, code: "cannot-answer" });
      setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer(req) { const t = await req.call("my_score", {}); return { outcome: "answered", text: `Jev says: ${t!.text}`, sources: t!.sources }; } });
      const ok = await ask({ question: "Where do I stand?" }, { actor: me.actor });
      expect(ok.ok).toBe(true); if (ok.ok) expect(said(ok)).toContain("Jev says: Score");
    } finally { setEngineForTests(null); }
  });

  it("draft a job: a draft with field, type and done criteria from the description is saved through the drafts act and handed over; metered; a description it cannot place is refused and refunded", async () => {
    // @spec §The assistant · 7, 11, U3, U5
    await fields();
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("credit_prices").values({ kind: "draft", credits: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Me");
    expect(await quote(me.co.id)).toMatchObject({ draft: 1 }); // the price is shown before asking
    const r = await ask({ question: "Draft a job for a security review of our bridge contracts, a fuzz suite and a written report" }, { actor: me.actor });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    const drafts = await db().selectFrom("job_drafts").select(["id", "body"]).where("company_id", "=", me.co.id).execute();
    expect(drafts.length).toBe(1);
    const body = drafts[0]!.body as { title: string; fieldId: string; description: string; criteria: { text: string }[] };
    expect(body.fieldId).toBe("SC");
    expect(body.title).toMatch(/^A security review of our bridge contracts/);
    expect(body.criteria.map((c) => c.text)).toEqual(["Handed over: a security review of our bridge contracts", "Handed over: a fuzz suite", "Handed over: a written report", "Reviewed by the poster against this list with nothing left open"]); // drawn from the description, not three fixed lines
    if (r.ok) {
      expect(said(r)).toContain("Drafted"); expect(said(r)).toContain("4 done criteria");
      expect((r.shows as { sources: { href: string }[] }).sources[0]!.href).toBe(`/jobs/new?draft=${drafts[0]!.id}`); // opens in the job form
    }
    expect((await quote(me.co.id)).balance).toBe(359);
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", me.co.id).executeTakeFirst()).toBeUndefined(); // nothing on the market
    const cake = await ask({ question: "draft a job: bake a three-tier wedding cake" }, { actor: me.actor });
    expect(cake).toMatchObject({ ok: false, code: "cannot-answer" });
    if (!cake.ok) expect(cake.says).toContain("I cannot tell which field");
    expect((await quote(me.co.id)).balance).toBe(359); // a refusal costs nothing
    expect((await db().selectFrom("job_drafts").select("id").where("company_id", "=", me.co.id).execute()).length).toBe(1);
    expect((await db().selectFrom("engine_calls").select(["kind", "outcome", "adapter"]).where("company_id", "=", me.co.id).orderBy("created_at").execute())).toEqual([{ kind: "draft", outcome: "answered", adapter: "rules" }, { kind: "draft", outcome: "refused", adapter: "rules" }]);
    // an engine that drafts (the model, in production) is what the act calls; its type and criteria are what the form opens with
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer() { return { outcome: "refused", reason: "no" }; },
      async draftJob() { return { outcome: "answered", by: "model", draft: { title: "Differential audit of the staking upgrade", fieldId: "SC", typeCode: "SEC.AUDIT.DIFF", description: "The diff since v1.2.", criteria: ["Both commits named", "Every finding with a severity"] }, usage: { inputTokens: 10, outputTokens: 5, model: "jev-0.1" } }; } });
    try {
      const m = await ask({ question: "Please draft a job posting: review the staking upgrade" }, { actor: me.actor });
      expect(m.ok).toBe(true);
      const last = await db().selectFrom("job_drafts").select("body").where("company_id", "=", me.co.id).orderBy("updated_at", "desc").orderBy("id", "desc").executeTakeFirstOrThrow(); // ids are time-ordered
      expect(last.body).toMatchObject({ jobTypeCode: "SEC.AUDIT.DIFF", criteria: [{ text: "Both commits named" }, { text: "Every finding with a severity" }] });
      if (m.ok) expect(said(m)).not.toContain("come from the parts of your description");
    } finally { setEngineForTests(null); }
  });

  it("a thin record is a refusal and costs nothing, even when the answer read a row or two", async () => {
    // @spec §The assistant · 4, U6
    await fields();
    await db().insertInto("fields").values({ id: "RS", name: "Research & Data", hue_solid: "#cc2ba8", hue_room: "#fae1f4", hue_deep: "#7d1a67", position: 7 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Me"); const other = await company("Other");
    const j = shows(await post({ title: "Measure the mempool", description: "", fieldId: "RS", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: other.actor }));
    await accept({ jobId: j.jobId }, { actor: me.actor }); await deliver({ jobId: j.jobId }, { actor: me.actor }); await confirm({ jobId: j.jobId }, { actor: me.actor }); await confirm({ jobId: j.jobId }, { actor: other.actor });
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; },
      async answer(req) { const t = await req.call("market_prices", { field: "RS" }); return { outcome: "answered", text: `Research & Data has only ${t!.rows} settled job, too thin; I won't estimate.`, sources: t!.sources }; } });
    try {
      const before = (await quote(me.co.id)).balance;
      const r = await ask({ question: "What does Research & Data pay?" }, { actor: me.actor });
      expect(r).toMatchObject({ ok: false, code: "cannot-answer" });
      if (!r.ok) expect(r.says).toContain("too thin");
      expect((await quote(me.co.id)).balance).toBe(before);
      expect((await db().selectFrom("engine_calls").select("outcome").where("company_id", "=", me.co.id).execute())).toEqual([{ outcome: "refused" }]);
    } finally { setEngineForTests(null); }
  });

  it("compare: two fields by what settled work pays, and one field over two periods; thin windows say so", async () => {
    // @spec §The assistant · 6
    await fields();
    const me = await company("Me");
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 }).onConflict((oc) => oc.doNothing()).execute();
    // earlier tests in this file settled PR work; Capital has none: the answer names both sides, and says "too few" for the thin one (§The assistant · 4)
    const f = await ask({ question: "compare Protocol Engineering and Capital" }, { actor: me.actor });
    expect(said(f)).toContain("Protocol Engineering:"); expect(said(f)).toContain("Capital:"); expect(said(f)).toMatch(/too few|too thin/);
    const p = await ask({ question: "compare Protocol Engineering over 90 and 365 days" }, { actor: me.actor });
    expect(said(p)).toContain("last 90 days"); expect(said(p)).toContain("last 365 days");
    expect(await ask({ question: "compare nothingfield and otherfield" }, { actor: me.actor })).toMatchObject({ ok: false });
  });
});

describe("the status line", () => {
  it("is one plain line: the answer's first sentence with its markdown stripped, never the whole answer (verify-CD D-SHOULD-7)", () => {
    expect(statusLine("**What you're owed**\n- Halide Audits owes you £950 for J-1.\n\n**Why your score is 41/100**\n- identity 14/20")).toBe("Answered: Halide Audits owes you £950 for J-1. The rest is in the thread.");
    expect(statusLine("You have 2 confirmed deliveries worth £30.00.")).toBe("Answered: You have 2 confirmed deliveries worth £30.00.");
    expect(statusLine("See [your record](/record/x). Then more.")).toBe("Answered: See your record. The rest is in the thread.");
    expect(statusLine("   ")).toBe("Answered; see the thread.");
    expect(statusLine("**x** ".repeat(5) + "y".repeat(300))).not.toContain("**");
  });
});
