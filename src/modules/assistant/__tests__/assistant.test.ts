import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, metered } from "@/core/ports/engine";
import { ask, statusLine, ASK_LIMITS, cannotAnswer } from "../acts/ask";
import { askHelp } from "../acts/help";
import { TOOLS, companyNamed } from "../tools";
import { answerSystem, historyMessages, NO_ANSWER } from "@/core/engine/claude";
import { draftTerms } from "@/core/engine/draft";
import { isJobCode } from "@/core/ids";
import type { Outcome } from "@/core/act";
import { threads, thread, quote } from "../queries";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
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
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}

describe("the assistant", () => {
  it("an empty record is refused, costs nothing and is recorded; an answer carries sources and is metered; threads are private; questions outside the shapes are refused by name", async () => {
    // @spec §The assistant · 1, 2, 4, 5, 10, 11, U1, U2, U4, U5, U6
    await fields();
    const me = await company("Me"); const other = await company("Other");
    expect((await quote(me.co.id)).balance).toBe(50); // Free's once-in-a-life credits show before the first question, not after it
    const empty = await ask({ question: "What have I delivered?" }, { actor: me.actor });
    expect(empty).toMatchObject({ ok: false, code: "cannot-answer" });
    if (!empty.ok) { expect(empty.says).toContain("too thin"); expect(empty.says).toContain("No credit was taken"); }
    expect((await quote(me.co.id)).balance).toBe(50);
    // a refusal is kept in the conversation like an answer, uncharged, and the sentence links to it (25 T-18)
    const kept = await threads(me.co.id, me.p.id);
    expect(kept.length).toBe(1);
    expect(!empty.ok && empty.href).toBe(`/assistant/${kept[0]!.id}`);
    const keptTurns = (await thread(kept[0]!.id, me.co.id, me.p.id))!.turns;
    expect(keptTurns.map((u) => [u.role, u.credits])).toEqual([["member", 0], ["assistant", 0]]);
    expect(keptTurns[1]!.body).toContain("too thin");
    expect((await db().selectFrom("engine_calls").select("outcome").where("company_id", "=", me.co.id).execute())).toEqual([{ outcome: "refused" }]);

    await settle(other, me, "1000"); await settle(other, me, "2000");
    const a = await ask({ question: "What have I delivered so far?" }, { actor: me.actor });
    expect(a.ok).toBe(true);
    const { threadId, sources } = shows(a) as { threadId: string; sources: { table: string; href: string }[] };
    expect(sources.length).toBe(2);
    expect(sources[0]!.table).toBe("jobs");
    expect(said(a)).toContain("2 confirmed deliveries worth £30");
    expect(a.ok && a.says).toMatch(/^Answered: /); // the status line is one plain line; the answer is in the thread
    expect((await quote(me.co.id)).balance).toBe(49);
    const t = (await thread(threadId, me.co.id, me.p.id))!;
    expect(t.turns.map((u) => u.role)).toEqual(["member", "assistant"]);
    expect(t.turns[1]!.sources.length).toBe(2);
    expect(t.turns[1]!.credits).toBe(1);
    expect(await thread(threadId, other.co.id, other.p.id)).toBeNull();
    expect(await ask({ threadId, question: "And my score?" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    const s = await ask({ threadId, question: "Why is my score what it is?" }, { actor: me.actor });
    expect(s.ok).toBe(true); if (s.ok) expect(said(s)).toContain("confirmed by clients");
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

  it("two metered calls of one kind at once each claim their own spend row; a refund's running balance is the ledger's (26 Q-17)", async () => {
    await fields();
    const me = await company("Metered");
    const who = { companyId: me.co.id, personId: me.p.id };
    let release!: () => void; const slow = new Promise<void>((r) => { release = r; });
    const a = metered(who, "answer", { q: "a" }, async () => { await slow; return { outcome: "answered" as const }; });
    await new Promise((r) => setTimeout(r, 50));
    const b = await metered(who, "answer", { q: "b" }, async () => ({ outcome: "answered" as const })); // finishes first
    release(); const done = await a;
    const spends = await db().selectFrom("credit_ledger").select(["engine_call_id"]).where("company_id", "=", me.co.id).where("reason", "=", "spend:answer").execute();
    expect(spends.map((x) => x.engine_call_id).sort()).toEqual([b.callId, done.callId].sort()); // the first to finish no longer takes both
    const r = await metered(who, "answer", { q: "c" }, async () => ({ outcome: "error" as const }));
    const sum = await db().selectFrom("credit_ledger").select((eb) => eb.fn.sum<number>("delta").as("n")).where("company_id", "=", me.co.id).executeTakeFirstOrThrow();
    const refund = await db().selectFrom("credit_ledger").select("balance_after").where("engine_call_id", "=", r.callId).where("reason", "=", "refund:answer").executeTakeFirstOrThrow();
    expect(refund.balance_after).toBe(Number(sum.n)); expect(r.balance).toBe(Number(sum.n));
  });

  it("a picked model's weight multiplies the credits a metered call takes (Kirill 2026-11-16)", async () => {
    await fields();
    const me = await company("Weighed");
    const one = await metered({ companyId: me.co.id, personId: me.p.id }, "answer", { q: "a" }, async () => ({ outcome: "answered" as const }));
    const two = await metered({ companyId: me.co.id, personId: me.p.id }, "answer", { q: "b" }, async () => ({ outcome: "answered" as const }), 25_000, 2.5);
    expect(one.price).toBeGreaterThan(0);
    expect(two.price).toBe(Math.ceil(one.price * 2.5)); expect(two.credits).toBe(two.price);
  });

  it("with no credits left a metered call is refused, says how to get more and links to the credits on Plans (QA STU-10)", async () => {
    await fields();
    const me = await company("Spent");
    // Free's 50 once were given and spent, and Free gives nothing a month (Plans p1)
    await db().insertInto("credit_ledger").values([{ id: crypto.randomUUID(), company_id: me.co.id, delta: 0, balance_after: 0, reason: `grant:${new Date().toISOString().slice(0, 7)}` }, { id: crypto.randomUUID(), company_id: me.co.id, delta: 0, balance_after: 0, reason: "grant:once" }]).execute();
    let ran = false;
    const r = await metered({ companyId: me.co.id, personId: me.p.id }, "answer", { q: "x" }, async () => { ran = true; return { outcome: "answered" as const }; }).catch((e) => e);
    expect(r).toMatchObject({ code: "no-credits", href: "/premium#credits" });
    expect(String(r.why)).toMatch(/You have 0 credits; this costs \d+\. .*bigger plan has more/);
    expect(ran).toBe(false);
  });

  it("assistant.help answers from the screen guide for anyone signed in, with no company and no credit; an unknown screen is refused; a guest must sign in (26 Q-24)", async () => {
    // @spec §The assistant · 10; GUIDELINES §66
    const op = await actorFor((await makePerson({ operator: true })).id); // an operator, between companies
    const before = await db().selectFrom("credit_ledger").select((eb) => eb.fn.countAll<number>().as("n")).executeTakeFirstOrThrow();
    const ok = await askHelp({ question: "What can I do here?", screen: "/market" }, { actor: op });
    expect(ok).toMatchObject({ ok: true, shows: { href: "/market" } });
    expect((await db().selectFrom("credit_ledger").select((eb) => eb.fn.countAll<number>().as("n")).executeTakeFirstOrThrow()).n).toEqual(before.n); // no credits, nothing written
    expect(await askHelp({ question: "what is the airspeed of a swallow", screen: null }, { actor: op })).toMatchObject({ ok: false, code: "no-screen" });
    expect(await askHelp({ question: "?", screen: null }, { actor: op })).toMatchObject({ ok: false, code: "input" });
    expect(await askHelp({ question: "What can I do here?", screen: "/market" }, { actor: null })).toMatchObject({ ok: false, code: "nobody" });
  });

  it("screen help: every screen has a guide; a question about the page is answered from it for free, by path or by name, and an unknown screen is refused", async () => {
    // @spec §The assistant · 1, 8 (help on every screen); SPEC §Every screen · 3 (a door to help)
    await fields();
    const me = await company("Helped");
    const { readdirSync, statSync } = await import("node:fs"); const { join } = await import("node:path");
    const pages: string[] = [];
    const walk = (dir: string, url: string) => { for (const e of readdirSync(dir)) { const f = join(dir, e); if (statSync(f).isDirectory()) walk(f, /^\(.*\)$/.test(e) ? url : `${url}/${e.replace(/^\[(\w+)\]$/, ":$1")}`); else if (e === "page.tsx") pages.push(url || "/"); } };
    walk(join(process.cwd(), "src/app"), "");
    const { anyGuideFor } = await import("../guide");
    expect(pages.filter((p) => !anyGuideFor(p.replace(/:\w+/g, "x")))).toEqual([]);
    const before = (await quote(me.co.id)).balance;
    // "this page" is the page it was asked from, not a page called "this" (the panel's first suggestion, 2026-10-26)
    const onThis = await ask({ question: "What can I do on this page?", screen: "/market" }, { actor: me.actor });
    expect(onThis.ok, onThis.ok ? "" : onThis.says).toBe(true);
    expect(shows<{ sources: { id: string }[] }>(onThis).sources.map((s) => s.id)).toEqual(["/market"]);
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
    expect(calls.map((c) => c.kind)).toEqual(["help", "help", "help", "help", "answer", "help"]);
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
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    const waiting = await ask({ question: "What do I need to do?" }, { actor: holder.actor });
    expect(waiting.ok).toBe(true); if (waiting.ok) { expect(said(waiting)).toContain(`${j.code} "Index the bridge": deliver`); expect((waiting.shows as { sources: { href: string }[] }).sources[0]!.href).toBe(`/jobs/${j.code}`); }
    const byCode = await ask({ question: `what is happening on ${j.code}?` }, { actor: poster.actor });
    expect(byCode.ok).toBe(true); if (byCode.ok) { expect(said(byCode)).toContain("is Taken: you posted it, taken by Holder"); expect(said(byCode)).toContain("Next: wait for delivery"); }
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
    expect((await quote(poster.co.id)).balance).toBe(50 - 1 - 4); // one for the job question, the Studio's four for the cut, nothing for the ask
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

  it("an answer with no words is a refusal and costs nothing, never an empty reply (status report 2026-12-11, B02)", async () => {
    // @spec §The assistant · 4, U6
    await fields();
    const me = await company("Silent");
    const before = (await quote(me.co.id)).balance;
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer(req) { const t = await req.call("my_money", {}); return { outcome: "answered", text: "  \n", sources: t!.sources }; } });
    try {
      const r = await ask({ question: "What am I owed?" }, { actor: me.actor });
      expect(r.ok).toBe(false);
      expect(said(r)).toContain("no answer was written");
      expect((await quote(me.co.id)).balance).toBe(before);
      const turns = await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select("u.body").where("t.company_id", "=", me.co.id).where("u.role", "=", "assistant").execute();
      expect(turns.every((u) => u.body.trim().length > 0)).toBe(true);
    } finally { setEngineForTests(null); }
  });

  it("a reply that says it cannot answer is a refusal and costs nothing, after a lookup too; the turn is kept with no credit (tester on live 2026-12-12)", async () => {
    // @spec §The assistant · 4, U6
    await fields();
    const me = await company("Cannot");
    const before = (await quote(me.co.id)).balance;
    for (const text of [`${NO_ANSWER} No tool reads your calendar.`, "I can't answer that from your record: nothing there covers holidays.", "Sorry, I don't have the data to say."]) {
      setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer(req) { const t = await req.call("my_money", {}); return { outcome: "answered", text, sources: t!.sources }; } });
      try {
        const r = await ask({ question: "When is my next holiday?" }, { actor: me.actor });
        expect(r.ok).toBe(false);
        expect(said(r)).toContain("No credit was taken.");
        expect(said(r)).not.toContain(NO_ANSWER);
      } finally { setEngineForTests(null); }
    }
    expect((await quote(me.co.id)).balance).toBe(before);
    const turns = await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select(["u.credits", "u.body"]).where("t.company_id", "=", me.co.id).where("u.role", "=", "assistant").execute();
    expect(turns.length).toBe(3);
    expect(turns.every((u) => u.credits === 0)).toBe(true);
    // an answer that only mentions what it cannot find is still an answer, and charged
    expect(cannotAnswer("You have no late jobs. I can't see any jobs past their due date.")).toBeNull();
    expect(cannotAnswer("I cannot find any open disputes, so nothing waits on you.")).toBeNull();
    expect(cannotAnswer("**I cannot answer that** from the record.")).not.toBeNull();
    expect(answerSystem()).toContain(NO_ANSWER);
  });

  it("money held for work not yet delivered is 'held for your work', never 'owed' (26 C-26)", async () => {
    await fields();
    const me = await company("Holder"); const poster = await company("Poster");
    const jobId = crypto.randomUUID();
    await db().insertInto("jobs").values({ id: jobId, code: `J-OW${jobId.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster.co.id, holder_company_id: me.co.id, title: "x", field_id: "PR", price: 90000, currency: "GBP", state: "accepted", posted_at: new Date(), accepted_at: new Date() }).execute();
    await db().insertInto("holds").values({ id: crypto.randomUUID(), job_id: jobId, amount: 90000, currency: "GBP", payer_company_id: poster.co.id, payee_company_id: me.co.id, rail: "manual", state: "held", held_at: new Date() }).execute();
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer(req) { const t = await req.call("my_money", {}); return { outcome: "answered", text: t!.text, sources: t!.sources }; } });
    try {
      const r = await ask({ question: "What am I owed?" }, { actor: me.actor });
      expect(r.ok).toBe(true);
      if (r.ok) { expect(said(r)).toContain("Held for your work, paid to you once it is delivered and both sides tick: £900"); expect(said(r)).toContain("Owed to you now (delivered, ticked or released): nothing"); }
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
    expect((await quote(me.co.id)).balance).toBe(49);
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", me.co.id).executeTakeFirst()).toBeUndefined(); // nothing on the market
    const cake = await ask({ question: "draft a job: bake a three-tier wedding cake" }, { actor: me.actor });
    expect(cake).toMatchObject({ ok: false, code: "cannot-answer" });
    if (!cake.ok) expect(cake.says).toContain("I cannot tell which field");
    expect((await quote(me.co.id)).balance).toBe(49); // a refusal costs nothing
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
    await acceptNow({ jobId: j.jobId }, { actor: me.actor }); await deliver({ jobId: j.jobId }, { actor: me.actor }); await confirm({ jobId: j.jobId }, { actor: me.actor }); await confirm({ jobId: j.jobId }, { actor: other.actor });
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

describe("the assistant, round 25 (T-17, T-18, T-19)", () => {
  const jev = (answer: Parameters<typeof setEngineForTests>[0] extends infer E ? E extends { answer: infer A } ? A : never : never) => setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, answer });

  it("each answer carries the rows it read into the next turn's history, and the standing orders say to answer only the latest question (T-17 a)", async () => {
    await fields();
    const me = await company("Hist");
    const seen: { role: string; body: string; sources?: unknown[] }[][] = [];
    jev(async (req) => { seen.push(req.history); const t = await req.call("my_score", {}); return { outcome: "answered", text: `Score: ${t!.text}`, sources: t!.sources }; });
    try {
      const first = await ask({ question: "Where do I stand?" }, { actor: me.actor });
      const { threadId } = shows(first) as { threadId: string };
      await ask({ threadId, question: "And now?" }, { actor: me.actor });
      expect(seen[1]!.map((h) => h.role)).toEqual(["member", "assistant"]);
      expect(seen[1]![1]!.sources!.length).toBeGreaterThan(0);
      expect(seen[1]![0]!.sources).toBeUndefined();
    } finally { setEngineForTests(null); }
    const msgs = historyMessages([{ role: "member", body: "What waits on me?" }, { role: "assistant", body: "2 things.", sources: [{ table: "jobs", id: "1", label: "J-PRAAAAB", href: "/jobs/J-PRAAAAB" }, { table: "jobs", id: "1", label: "J-PRAAAAB", href: "/jobs/J-PRAAAAB" }] }, { role: "assistant", body: "Too thin.", sources: [] }]);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant", "assistant"]);
    expect(msgs[1]!.content).toBe("2 things.\n\n[read from: J-PRAAAAB]");
    expect(msgs[2]!.content).toContain("[not answered");
    expect(answerSystem(null)).toContain("Answer only the latest question");
    expect(answerSystem(null)).toContain("Never say or suggest that an earlier answer was given without a lookup");
    expect(answerSystem("/money")).toContain("/money");
  });

  it("a row read twice is one source, not two chips (T-17 c)", async () => {
    await fields();
    const me = await company("Dupes");
    jev(async (req) => { const a = await req.call("my_score", {}); const b = await req.call("my_score", {}); return { outcome: "answered", text: "Twice.", sources: [...a!.sources, ...b!.sources] }; });
    try {
      const r = await ask({ question: "Where do I stand?" }, { actor: me.actor });
      const src = (shows(r) as { sources: { table: string; id: string }[] }).sources;
      expect(src.length).toBe(new Set(src.map((x) => `${x.table}:${x.id}`)).size);
      const t = (await thread((shows(r) as { threadId: string }).threadId, me.co.id, me.p.id))!;
      expect(t.turns[1]!.sources.length).toBe(src.length);
    } finally { setEngineForTests(null); }
  });

  it("a company is found by name or handle in any case, a demo company is found and labelled, a near match is not guessed between; compare takes names (T-17 b)", async () => {
    await fields();
    const tag = Math.random().toString(36).slice(2, 7);
    const asker = await company("Asker");
    const kes = await company(`Kestrel ${tag} Audits`); const hal = await company(`Halide ${tag} Audits`);
    await db().updateTable("companies").set({ demo: true }).where("id", "=", hal.co.id).execute();
    expect((await companyNamed(`kestrel ${tag} audits`)).row?.id).toBe(kes.co.id);
    expect((await companyNamed(`@${kes.co.handle.toUpperCase()}`)).row?.id).toBe(kes.co.id);
    expect((await companyNamed(`Halide ${tag} Audits?`)).row?.id).toBe(hal.co.id);
    expect((await companyNamed(tag)).several.map((c) => c.name).sort()).toEqual([`Halide ${tag} Audits`, `Kestrel ${tag} Audits`]);
    const one = TOOLS.find((t) => t.name === "company")!;
    const h = await one.run({ handle: `HALIDE ${tag} AUDITS` }, asker.actor);
    expect(h.text).toContain("a demonstration company"); expect(h.sources[0]!.label).toContain("(demo)");
    expect((await one.run({ handle: `Nobody ${tag} Here` }, asker.actor)).text).toContain(`No listed company is called "Nobody ${tag} Here"`);
    const cmp = await ask({ question: `Compare Kestrel ${tag} Audits and Halide ${tag} Audits` }, { actor: asker.actor });
    expect(cmp.ok, JSON.stringify(cmp)).toBe(true);
    expect(said(cmp)).toContain(`Kestrel ${tag} Audits (@${kes.co.handle})`); expect(said(cmp)).toContain(`Halide ${tag} Audits (a demonstration company`);
    // a company out of the directory stays out of the lookup
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", kes.co.id).execute();
    expect((await companyNamed(`Kestrel ${tag} Audits`)).row).toBeNull();
  });

  it("a job code is read in the generator's shape: seven characters after the dash is right, and a well-formed code not found is never called too long (T-17 d)", async () => {
    await fields();
    const me = await company("Codes");
    const j = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
    expect(isJobCode(j.code)).toBe(true); expect(j.code.length - 2).toBe(7);
    expect(isJobCode("J-SCAAACP")).toBe(true); expect(isJobCode("j-scaaacp")).toBe(true);
    expect(isJobCode("J-ZZZZZZ")).toBe(false); expect(isJobCode("J-SCAAAC1")).toBe(false); // 1 is not in the alphabet
    expect(TOOLS.find((t) => t.name === "job_status")!.description).toContain("seven after the dash");
    const unseen = await ask({ question: "Tell me about job J-SCZZZZZ" }, { actor: me.actor });
    expect(unseen.ok).toBe(false); if (!unseen.ok) { expect(unseen.says).toContain("No job J-SCZZZZZ that you may see."); expect(unseen.says).not.toContain("A job code is"); }
    const bad = await ask({ question: "Tell me about job J-ZZZZZZ" }, { actor: me.actor });
    if (!bad.ok) expect(bad.says).toContain("A job code is J-, two letters and five characters");
  });

  it("a question that runs past the limit is stopped, said plainly, kept and not charged (T-18)", async () => {
    await fields();
    const me = await company("Slow");
    const before = (await quote(me.co.id)).balance;
    const was = ASK_LIMITS.answer; ASK_LIMITS.answer = 60;
    jev(() => new Promise(() => {})); // never answers and never listens to the signal
    try {
      const r = await ask({ question: "What am I owed?" }, { actor: me.actor });
      expect(r).toMatchObject({ ok: false, code: "timeout" });
      if (!r.ok) { expect(r.says).toContain("No answer came within"); expect(r.says).toContain("No credit was taken"); }
      expect((await quote(me.co.id)).balance).toBe(before);
      expect(await db().selectFrom("engine_calls").select(["outcome", "refusal_reason"]).where("company_id", "=", me.co.id).execute()).toEqual([{ outcome: "error", refusal_reason: "timed out" }]);
      const kept = await threads(me.co.id, me.p.id);
      expect(kept.length).toBe(1);
      expect((await thread(kept[0]!.id, me.co.id, me.p.id))!.turns.map((u) => u.credits)).toEqual([0, 0]);
    } finally { ASK_LIMITS.answer = was; setEngineForTests(null); }
  });

  it("a refused follow-up is kept in its conversation; an answer after it is charged as usual (T-18)", async () => {
    await fields();
    const me = await company("Follow");
    jev(async (req) => { const t = await req.call("my_score", {}); return { outcome: "answered", text: t!.text, sources: t!.sources }; });
    let threadId = "";
    try { threadId = (shows(await ask({ question: "Where do I stand?" }, { actor: me.actor })) as { threadId: string }).threadId; } finally { setEngineForTests(null); }
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 }).onConflict((oc) => oc.doNothing()).execute();
    const thin = await ask({ threadId, question: "What does Capital pay?" }, { actor: me.actor }); // no settled Capital work: thin
    expect(thin.ok).toBe(false);
    const t = (await thread(threadId, me.co.id, me.p.id))!;
    expect(t.turns.map((u) => [u.role, u.credits])).toEqual([["member", 0], ["assistant", 1], ["member", 0], ["assistant", 0]]);
    expect(t.turns[2]!.body).toBe("What does Capital pay?");
    expect((await quote(me.co.id)).balance).toBe(49);
  });

  it("a drafted job keeps the budget and deadline stated in the request, and they do not become scope (T-19)", async () => {
    await fields();
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
    const now = new Date("2026-10-18T10:00:00Z");
    expect(draftTerms("an accessibility audit of our web app, budget about £2000, within 3 weeks", now, "Europe/London")).toEqual({ brief: "an accessibility audit of our web app", price: "2000", currency: "GBP", deadline: "2026-11-08T18:00" });
    expect(draftTerms("an indexer with a budget of 1.5k USDC and a deadline of 2026-12-01", now, "UTC")).toMatchObject({ brief: "an indexer", price: "1500", currency: "USDC", deadline: "2026-12-01T18:00" });
    expect(draftTerms("a logo for $750 by 3 March", now, "UTC")).toMatchObject({ brief: "a logo", price: "750", currency: "USD", deadline: "2027-03-03T18:00" });
    expect(draftTerms("a dashboard, 2,500 GBP, done in two weeks", now, "UTC")).toMatchObject({ brief: "a dashboard", price: "2500", deadline: "2026-11-01T18:00" });
    expect(draftTerms("analyse 6 months of data over 3 chains", now, "UTC")).toEqual({ brief: "analyse 6 months of data over 3 chains" }); // nothing stated, nothing set
    const me = await company("Terms");
    const r = await ask({ question: "draft a job: a security review of our staking contract, budget about £2000, within 3 weeks" }, { actor: me.actor });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    const body = (await db().selectFrom("job_drafts").select("body").where("company_id", "=", me.co.id).executeTakeFirstOrThrow()).body as { price?: string; currency?: string; deadline?: string; description: string; criteria: { text: string }[] };
    expect(body).toMatchObject({ price: "2000", currency: "GBP" });
    expect(body.deadline).toMatch(/^\d{4}-\d{2}-\d{2}T18:00$/);
    expect(body.description).not.toMatch(/budget|£|weeks/);
    expect(body.criteria.map((c) => c.text).join(" ")).not.toMatch(/budget|£|weeks/);
    expect(said(r)).toContain("It keeps your price, £2,000, and your deadline");
  });
});
