import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { toolByName } from "../tools";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm, handBack } from "@/modules/jobs/acts/move";
import type { Actor } from "@/core/session";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>) {
  const j = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}
const run = async (tool: string, input: Record<string, unknown>, actor: Actor) => toolByName(tool)!.run(input, actor);

describe("the assistant tells only what the record shows the asker", () => {
  it("company, compare and suppliers follow field visibility and the score audience; a company that left the directory is not suggested (P1-1, P1-3, P4-2)", async () => {
    await fields();
    const tag = `av${Date.now().toString(36)}`;
    const poster = await company(`${tag} Poster`); const subject = await company(`${tag} Subject`); const third = await company(`${tag} Third`);
    await settle(poster, subject);
    await db().updateTable("companies").set({ score: 71, score_audience: "counterparties", trade: "Auditor", location: "Lisbon" }).where("id", "=", subject.co.id).execute();
    await db().insertInto("record_visibility").values({ company_id: subject.co.id, field: "location", audience: "counterparties" }).execute();

    const toThird = await run("company", { handle: subject.co.handle }, third.actor);
    expect(toThird.text).toContain(`${tag} Subject`); expect(toThird.text).toContain("Auditor");
    expect(toThird.text).not.toContain("score"); expect(toThird.text).not.toContain("Lisbon");
    const toPoster = await run("company", { handle: subject.co.handle }, poster.actor); // a counterparty: both sides ticked
    expect(toPoster.text).toContain("score 71"); expect(toPoster.text).toContain("Lisbon");
    const cmp = await run("compare", { a: subject.co.handle, b: poster.co.handle }, third.actor);
    expect(cmp.text).not.toContain("score 71"); expect(cmp.text).not.toContain("Lisbon");

    const sup = await run("suppliers_for_field", { field: "PR" }, third.actor);
    expect(sup.text).toContain(`${tag} Subject`); expect(sup.text).not.toContain("score 71");
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", subject.co.id).execute();
    expect((await run("suppliers_for_field", { field: "PR" }, third.actor)).text).not.toContain(`${tag} Subject`);
  });

  it("job status tells the hold and its amount to the two sides only (P4-1)", async () => {
    await fields();
    const poster = await company("Poster"); const holder = await company("Holder"); const third = await company("Third");
    const j = await settle(poster, holder);
    await db().insertInto("holds").values({ id: uuidv7(), job_id: j.jobId, payer_company_id: poster.co.id, payee_company_id: holder.co.id, amount: 98765, currency: "GBP", rail: "manual", state: "held" }).execute();
    expect((await run("job_status", { code: j.code }, poster.actor)).text).toContain("held");
    expect((await run("job_status", { code: j.code }, holder.actor)).text).toContain("987.65");
    const told = (await run("job_status", { code: j.code }, third.actor)).text;
    expect(told).toContain(j.code); expect(told).not.toContain("987.65"); expect(told).not.toMatch(/\bheld\b|pending/);
  });

  it("a handed-back job mentions a refund only when money was held, and only to its two sides (27 S-14)", async () => {
    await fields();
    const poster = await company("Poster"); const holder = await company("Holder"); const third = await company("Third");
    const post1 = async (hold: string) => shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold, kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    const none = await post1("none");
    await acceptNow({ jobId: none.jobId }, { actor: holder.actor }); await handBack({ jobId: none.jobId, reason: "Out of capacity" }, { actor: holder.actor });
    for (const a of [poster.actor, holder.actor, third.actor]) {
      const t = (await run("job_status", { code: none.code }, a)).text;
      expect(t).toContain("Next: the holder gave it back."); expect(t).not.toMatch(/refund/i);
    }
    const held = await post1("none");
    await acceptNow({ jobId: held.jobId }, { actor: holder.actor }); await handBack({ jobId: held.jobId, reason: "Out of capacity" }, { actor: holder.actor });
    await db().insertInto("holds").values({ id: uuidv7(), job_id: held.jobId, payer_company_id: poster.co.id, payee_company_id: holder.co.id, amount: 1000, currency: "GBP", rail: "manual", state: "refunded" }).execute();
    expect((await run("job_status", { code: held.code }, poster.actor)).text).toContain("Next: the holder gave it back; the refund to the poster is pending.");
    const told = (await run("job_status", { code: held.code }, third.actor)).text;
    expect(told).toContain("Next: the holder gave it back."); expect(told).not.toMatch(/refund/i);
  });

  it("price sources never name a direct job to a company that is not on it (P4-3)", async () => {
    await fields();
    const poster = await company("Poster"); const holder = await company("Holder"); const third = await company("Third");
    const code = `J-D${uuidv7().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    await db().insertInto("jobs").values({ id: uuidv7(), code, company_id: poster.co.id, holder_company_id: holder.co.id, title: "Private work", field_id: "PR", price: 5000, currency: "GBP", state: "confirmed", direct: true, visibility: "members", posted_at: new Date(Date.now() - 86400_000), accepted_at: new Date(Date.now() - 3600_000), confirmed_at: new Date() }).execute();
    const codes = (r: { sources: { label: string }[] }) => r.sources.map((s) => s.label);
    expect(codes(await run("market_prices", { field: "PR" }, poster.actor))).toContain(code);
    expect(codes(await run("market_prices", { field: "PR" }, third.actor))).not.toContain(code);
    expect(codes(await run("compare_periods", { field: "PR", daysA: 30, daysB: 90 }, third.actor))).not.toContain(code);
  });
  it("my jobs lists the ongoing jobs the company posted and holds, never another company's, and none that are finished", async () => {
    await fields();
    const a = await company("Jobs A"); const b = await company("Jobs B"); const c = await company("Jobs C");
    const mk = async (who: typeof a, title: string, visibility: "public" | "members" = "public") => shows(await post({ title, description: "Scope", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 5 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility }, { actor: who.actor })) as { jobId: string; code: string };
    const posted = await mk(a, "Posted by A"); const taken = await mk(b, "Taken by A"); const done = await mk(a, "Finished one"); const hidden = await mk(c, "Private of C", "members");
    await acceptNow({ jobId: taken.jobId }, { actor: a.actor });
    await acceptNow({ jobId: done.jobId }, { actor: b.actor }); await deliver({ jobId: done.jobId }, { actor: b.actor }); await confirm({ jobId: done.jobId }, { actor: b.actor }); await confirm({ jobId: done.jobId }, { actor: a.actor });
    const r = await run("my_jobs", {}, a.actor);
    expect(r.jobs?.map((j) => [j.code, j.side])).toEqual(expect.arrayContaining([[posted.code, "posted"], [taken.code, "working"]]));
    expect(r.jobs).toHaveLength(2);
    expect(r.text).not.toContain(done.code); expect(r.text).not.toContain(hidden.code);
    // every job posted is counted, the finished one too, or "how many have I posted" was answered with the ongoing ones (live check 2026-12-11)
    expect(r.text).toMatch(/^Posted by this company in all: 2 \((1 open, 1 both ticked|1 both ticked, 1 open)\)\. 2 ongoing jobs:/);
    expect((await run("my_jobs", { state: "open" }, a.actor)).text).not.toContain("in all");
    expect(r.counted).toBeUndefined();
    const gone = await mk(a, "Withdrawn one"); await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", gone.jobId).execute();
    expect(await run("my_jobs", {}, a.actor)).toMatchObject({ rows: 2, counted: { table: "jobs", n: 3 } });
    expect((await run("my_jobs", { text: "Posted" }, a.actor)).counted).toBeUndefined();
    expect((await run("job_status", { code: taken.code }, a.actor)).jobs?.[0]).toMatchObject({ code: taken.code, side: "working" });
    expect((await run("job_status", { code: posted.code }, c.actor)).jobs).toBeUndefined();
    expect((await run("my_jobs", { state: "accepted" }, a.actor)).jobs?.map((j) => j.code)).toEqual([taken.code]);
    expect((await run("my_jobs", { text: "posted by" }, a.actor)).jobs?.map((j) => j.code)).toEqual([posted.code]);
    expect((await run("my_jobs", {}, c.actor)).jobs?.map((j) => j.code)).toEqual([hidden.code]);
  });
});
