// Rules 4 (Capital Tab p4 "can report unwanted messages, which counts against the sender's trust score"; DEVIATIONS: only an upheld report counts).
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { db, tx } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../events";
import "../jobs";
import { computeScore, RULE_CHANGES, SCORE_RULES, changesSince } from "../score";
import { recomputeScore } from "../acts/score";
import { recordFor } from "../queries";
import { ScoreExplained, Moves } from "../ui/record/Score";
import { open, send, report } from "@/modules/messages/acts/conversations";
import { decideReport } from "@/modules/admin/acts/reports";
import { appeal, decideAppeal } from "@/modules/moderation/acts/appeals";
import { updateCompany } from "@/modules/companies/acts/company";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(entity = true) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (entity) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: co.id, kind: "entity", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  await tx((t) => recomputeScore(t, co.id, null));
  return { p, co, actor };
}
type Co = Awaited<ReturnType<typeof company>>;
const operator = async () => actorFor((await makePerson({ operator: true })).id);
async function reported(sender: Co, reporter: Co) {
  const c = shows(await open({ toCompanyId: sender.co.id, body: "Hello." }, { actor: reporter.actor }));
  await send({ conversationId: c.conversationId, body: "Buy my token, 100x guaranteed." }, { actor: sender.actor });
  return shows(await report({ conversationId: c.conversationId, reason: "Unsolicited promotion." }, { actor: reporter.actor })).reportId;
}
const score = async (id: string) => (await db().selectFrom("companies").select("score").where("id", "=", id).executeTakeFirstOrThrow()).score;
const upheldRows = (subject: Co, by: Co, n: number, decidedAt = new Date()) => db().insertInto("reports").values(Array.from({ length: n }, () => ({ id: crypto.randomUUID(), kind: "conversation", subject_id: crypto.randomUUID(), by_company_id: by.co.id, by_person_id: by.p.id, reason: "Spam.", state: "decided", decision: "upheld", decision_reason: "Spam.", decided_at: decidedAt, subject_company_id: subject.co.id }))).execute();

describe("rules 4: an upheld report about a message counts against the sender (Capital Tab p4)", () => {
  it("an upheld report takes 5 off with a history row naming it; the company reads the date, anyone else the count; an upheld appeal gives it back", async () => {
    // @spec Capital Tab p4 (rules 4)
    const sender = await company(); const reporter = await company();
    expect(await score(sender.co.id)).toBe(15); // verified: 15 checked officially (rules 6)
    const rp = await reported(sender, reporter);
    expect(await score(sender.co.id)).toBe(15); // a member's report alone moves nothing
    const op = await operator();
    shows(await decideReport({ reportId: rp, decision: "upheld", reason: "Unsolicited promotion, twice." }, { actor: op }));
    expect(await score(sender.co.id)).toBe(10);
    const own = (await recordFor(sender.co.handle, sender.actor))!;
    expect(own.scoreHistory[0]).toMatchObject({ score: 10, cause_name: "report.decided", components: { conduct: { points: -5, upheld: 1 }, rules: SCORE_RULES } });
    expect(own.scoreTrace!.conduct).toEqual([{ reportId: rp, at: expect.any(Date) }]);
    expect(renderToStaticMarkup(createElement(Moves, { r: own, tz: "UTC" }))).toContain("a report about it was upheld"); // a message, a raise or, since rules 6, a line it claimed
    const ownHtml = renderToStaticMarkup(createElement(ScoreExplained, { r: own, tz: "UTC", own: true }));
    expect(ownHtml).toContain("A report about it, upheld");
    expect(ownHtml).toContain(`/help?appeal=${rp}#appeal`);
    const pub = (await recordFor(sender.co.handle, null))!;
    expect(pub.scoreTrace!.conduct).toEqual([]);
    expect(pub.scoreTrace!.counts.conduct).toBe(1);
    const pubHtml = renderToStaticMarkup(createElement(ScoreExplained, { r: pub, tz: "UTC", own: false }));
    expect(pubHtml).toContain("1 upheld report in the last year");
    expect(pubHtml).not.toContain("A report about it, upheld");
    expect(pubHtml).not.toContain(reporter.co.handle);

    const ap = shows(await appeal({ reportId: rp, about: "report", body: "It was a reply to their own question." }, { actor: sender.actor }));
    shows(await decideAppeal({ appealId: ap.appealId, decision: "upheld", reason: "On review they had asked." }, { actor: op }));
    expect(await score(sender.co.id)).toBe(15);
    expect((await recordFor(sender.co.handle, sender.actor))!.scoreHistory[0]).toMatchObject({ score: 15, cause_name: "appeal.decided" });
  });

  it("a dismissed report and an undecided one move nothing", async () => {
    // @spec Capital Tab p4 (rules 4)
    const sender = await company(); const reporter = await company(); const other = await company();
    const rp = await reported(sender, reporter);
    await reported(sender, other); // left undecided
    shows(await decideReport({ reportId: rp, decision: "dismissed", reason: "An ordinary pitch." }, { actor: await operator() }));
    expect(await score(sender.co.id)).toBe(15);
    expect((await computeScore(db(), sender.co.id)).components.conduct).toMatchObject({ points: 0, upheld: 0 });
    expect((await db().selectFrom("score_history").select("id").where("company_id", "=", sender.co.id).execute()).length).toBe(1);
  });

  it("at most 20 off, never below 0, and a report upheld more than 365 days ago drops off with its own history row", async () => {
    // @spec Capital Tab p4 (rules 4)
    const sender = await company(); const reporter = await company();
    await upheldRows(sender, reporter, 5);
    await tx((t) => recomputeScore(t, sender.co.id, null));
    expect(await score(sender.co.id)).toBe(0); // 15 less 20, never below 0
    expect((await computeScore(db(), sender.co.id)).components.conduct).toMatchObject({ points: -20, upheld: 5 });

    const thin = await company(false); // a person check and an email: 11
    await upheldRows(thin, reporter, 4);
    expect((await computeScore(db(), thin.co.id)).score).toBe(0);

    const aged = await company();
    await upheldRows(aged, reporter, 1, new Date(Date.now() - 366 * 86400_000));
    await upheldRows(aged, reporter, 1, new Date(Date.now() - 300 * 86400_000));
    await tx((t) => recomputeScore(t, aged.co.id, null));
    expect(await score(aged.co.id)).toBe(10);
    await db().updateTable("reports").set({ decided_at: new Date(Date.now() - 400 * 86400_000) }).where("subject_company_id", "=", aged.co.id).execute(); // a year on
    await enqueue("records.reportsAge"); await runOnce(10_000, "test");
    expect(await score(aged.co.id)).toBe(15);
    expect((await recordFor(aged.co.handle, aged.actor))!.scoreHistory[0]).toMatchObject({ score: 15, cause_name: "report.aged_out" });
  });

  it("the first count under rules 4 is its own history row, with the change in words, never credited to the event", async () => {
    // @spec Capital Tab p4 (rules 4); 27 R-3
    const me = await company(); const reporter = await company();
    await upheldRows(me, reporter, 1);
    const was = await computeScore(db(), me.co.id, 3);
    await db().updateTable("companies").set({ score: was.score, score_components: JSON.stringify(was.components) }).where("id", "=", me.co.id).execute();
    await db().insertInto("score_history").values({ id: crypto.randomUUID(), company_id: me.co.id, score: was.score, components: JSON.stringify(was.components), cause_event_id: null, at: new Date(Date.now() - 60_000) }).execute();
    expect(was.score).toBe(50);
    await updateCompany({ description: "We build and operate indexers for protocol teams across three chains." }, { actor: me.actor });
    const h = (await recordFor(me.co.handle, me.actor))!.scoreHistory;
    expect(h[0]).toMatchObject({ score: 10, cause_name: null, components: { recomputed: changesSince(3), rules: SCORE_RULES } }); // rules 4 and every later change, in words
    expect(changesSince(3)).toContain(RULE_CHANGES[4]);
    expect(RULE_CHANGES[4]).toMatch(/upheld/);
  });

  it("one conversation counts once however often it is reported; a demo company's report moves no real score; a room's report names nobody (review W3-close)", async () => {
    const sender = await company(); const a = await company(); const b = await company(); const demo = await company();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    const thread = crypto.randomUUID();
    const row = (by: Co) => ({ id: crypto.randomUUID(), kind: "conversation", subject_id: thread, by_company_id: by.co.id, by_person_id: by.p.id, reason: "Spam.", state: "decided", decision: "upheld", decision_reason: "Spam.", decided_at: new Date(), subject_company_id: sender.co.id });
    await db().insertInto("reports").values([row(a), row(a), row(b), row(b)]).execute(); // four reports, one thread
    await tx((t) => recomputeScore(t, sender.co.id, null));
    expect(await score(sender.co.id)).toBe(10);
    const other = await company();
    await upheldRows(other, demo, 3);
    await tx((t) => recomputeScore(t, other.co.id, null));
    expect(await score(other.co.id)).toBe(15);
    // a room's thread: any member could have written it, so the report is about the room, not a company
    const room = crypto.randomUUID();
    await db().insertInto("conversations").values({ id: room, kind: "job", title: "A job thread of three" }).execute();
    await db().insertInto("conversation_members").values([a, b, sender].map((x) => ({ conversation_id: room, company_id: x.co.id, joined_at: new Date() }))).execute();
    const rp = shows(await report({ conversationId: room, reason: "Abuse in the room." }, { actor: a.actor })).reportId;
    expect((await db().selectFrom("reports").select("subject_company_id").where("id", "=", rp).executeTakeFirstOrThrow()).subject_company_id).toBeNull();
    // a direct thread names the other side
    const direct = await reported(sender, b);
    expect((await db().selectFrom("reports").select("subject_company_id").where("id", "=", direct).executeTakeFirstOrThrow()).subject_company_id).toBe(sender.co.id);
  });

  it("a score counted under older rules is counted again by records.rulesRecount, with the rule change as its own history row (review W3-close)", async () => {
    const quiet = await company();
    await db().updateTable("companies").set({ score: 14, score_components: JSON.stringify({ rules: 2 }) }).where("id", "=", quiet.co.id).execute();
    await enqueue("records.rulesRecount"); await runOnce(10_000, "test");
    const after = await db().selectFrom("companies").select(["score", "score_components"]).where("id", "=", quiet.co.id).executeTakeFirstOrThrow();
    expect((after.score_components as { rules: number }).rules).toBe(SCORE_RULES);
    expect(after.score).toBe(15);
  });
});
