import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests } from "@/core/ports/engine";
import { ask } from "../acts/ask";
import { threads, thread, quote } from "../queries";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name = "Co") {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); await db().insertInto("credit_prices").values({ kind: "answer", credits: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price = "1000") {
  const j = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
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
    expect(a.ok && a.says).toContain("2 confirmed deliveries worth £30");
    expect((await quote(me.co.id)).balance).toBe(359);
    const t = (await thread(threadId, me.co.id, me.p.id))!;
    expect(t.turns.map((u) => u.role)).toEqual(["member", "assistant"]);
    expect(t.turns[1]!.sources.length).toBe(2);
    expect(t.turns[1]!.credits).toBe(1);
    expect(await thread(threadId, other.co.id, other.p.id)).toBeNull();
    expect(await ask({ threadId, question: "And my score?" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    const s = await ask({ threadId, question: "Why is my score what it is?" }, { actor: me.actor });
    expect(s.ok).toBe(true); if (s.ok) expect(s.says).toContain("delivery");
    expect((await thread(threadId, me.co.id, me.p.id))!.turns.length).toBe(4);
    const nope = await ask({ question: "Write me a poem about zebras" }, { actor: me.actor });
    expect(nope.ok).toBe(false); if (!nope.ok) expect(nope.says).toContain("I can answer about");
    const price = await ask({ question: "What does Protocol Engineering pay?" }, { actor: me.actor });
    expect(price.ok).toBe(false); if (!price.ok) expect(price.says).toContain("too few"); // two settled jobs: thin
    await settle(other, me, "3000");
    const p2 = await ask({ question: "What does Protocol Engineering pay?" }, { actor: me.actor });
    expect(p2.ok).toBe(true); if (p2.ok) expect(p2.says).toContain("median of £20");
    const cmp = await ask({ question: `Compare @${me.co.handle} and @${other.co.handle}` }, { actor: me.actor });
    expect(cmp.ok).toBe(true); if (cmp.ok) expect(cmp.says).toContain("2 confirmed deliveries".replace("2", "3"));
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
    expect(here.ok).toBe(true); if (here.ok) { expect(here.says).toContain("Money:"); expect(here.says).toContain("Fund a hold"); expect((here.shows as { sources: { href: string }[] }).sources[0]!.href).toBe("/money"); }
    expect((await quote(me.co.id)).balance).toBe(before); // help is free
    const job = await ask({ question: "how does this work", screen: "/jobs/J-PR2K3M9" }, { actor: me.actor });
    expect(job.ok).toBe(true); if (job.ok) expect(job.says).toContain("Job:");
    const named = await ask({ question: "what is the inbox page for?" }, { actor: me.actor });
    expect(named.ok).toBe(true); if (named.ok) expect(named.says).toContain("Inbox:");
    const nowhere = await ask({ question: "what can I do here" }, { actor: me.actor });
    expect(nowhere.ok).toBe(false); if (!nowhere.ok) expect(nowhere.says).toContain("Which screen");
    const unknown = await ask({ question: "what is the treasure page for" }, { actor: me.actor });
    expect(unknown.ok).toBe(false); if (!unknown.ok) expect(unknown.says).toContain("No screen answers");
    const calls = await db().selectFrom("engine_calls").select(["kind", "outcome"]).where("company_id", "=", me.co.id).orderBy("created_at").execute();
    expect(calls.map((c) => c.kind)).toEqual(["help", "help", "help", "answer", "help"]);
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
      expect(ok.ok).toBe(true); if (ok.ok) expect(ok.says).toContain("Jev says: Score");
    } finally { setEngineForTests(null); }
  });

  it("draft a job: the assistant writes a draft with done criteria and hands it to the member; nothing reaches the market", async () => {
    // @spec §The assistant · 7, U3
    await fields();
    const me = await company("Me");
    const r = await ask({ question: "draft a job for a security review of our bridge contracts" }, { actor: me.actor });
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.says).toContain("Drafted"); expect(r.says).toContain("done criteria"); }
    const drafts = await db().selectFrom("job_drafts").select("body").where("company_id", "=", me.co.id).execute();
    expect(drafts.length).toBe(1);
    expect((drafts[0]!.body as { criteria: { text: string }[] }).criteria.length).toBe(3);
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", me.co.id).executeTakeFirst()).toBeUndefined();
  });

  it("compare: two fields by what settled work pays, and one field over two periods; thin windows say so", async () => {
    // @spec §The assistant · 6
    await fields();
    const me = await company("Me");
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 }).onConflict((oc) => oc.doNothing()).execute();
    // earlier tests in this file settled PR work; Capital has none: the answer names both sides, and says "too few" for the thin one (§The assistant · 4)
    const f = await ask({ question: "compare Protocol Engineering and Capital" }, { actor: me.actor });
    expect(f.says).toContain("Protocol Engineering:"); expect(f.says).toContain("Capital:"); expect(f.says).toMatch(/too few|too thin/);
    const p = await ask({ question: "compare Protocol Engineering over 90 and 365 days" }, { actor: me.actor });
    expect(p.says).toContain("last 90 days"); expect(p.says).toContain("last 365 days");
    expect(await ask({ question: "compare nothingfield and otherfield" }, { actor: me.actor })).toMatchObject({ ok: false });
  });
});
