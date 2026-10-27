// Rules 3 (Milestones p1 §5 "A trust score starting at 50 after verification, with anti-gaming rules"; SPEC l.56 "each point traceable").
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { db, tx } from "@/core/db/client";
import "../events";
import "@/modules/money/events";
import { computeScore, scoreSplit, changesSince, SCORE_RULES, type Components } from "../score";
import { recomputeScore } from "../acts/score";
import { recordFor, licencesToConfirm } from "../queries";
import { declareLicence, confirmLicence } from "../acts/documents";
import { setScoreDetail } from "../acts/looks";
import { causeFor, scoreParts, ScoreExplained, Moves } from "../ui/record/Score";
import { updateCompany } from "@/modules/companies/acts/company";
import { recordResult } from "@/modules/verification/acts/record";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const check = (v: { person_id?: string; company_id?: string; kind: string; state?: string }) =>
  db().insertInto("identity_checks").values({ id: crypto.randomUUID(), provider: "manual", state: "passed", checked_by: "test", checked_at: new Date(), ...v }).execute();
async function company(opts: { person?: boolean; entity?: boolean; individual?: boolean } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  if (opts.individual) await db().updateTable("companies").set({ kind: "individual" }).where("id", "=", co.id).execute();
  if (opts.person !== false) await check({ person_id: p.id, kind: "person" });
  if (opts.entity) await check({ company_id: co.id, kind: "entity" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Co = Awaited<ReturnType<typeof company>>;
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
async function settle(poster: Co, holder: Co, title = "Work") {
  const j = shows(await post({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await accept({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor });
  await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}

describe("rules 3: a score starting at 50 after verification (Milestones p1 §5)", () => {
  it("a verified company's checks and facts count 50 whatever the profile holds; an unverified one counts as before; old rules read as they were", async () => {
    const fresh = await company({ entity: true });
    const s = await computeScore(db(), fresh.co.id);
    expect(s.components.identity).toMatchObject({ points: 20, verified: true });
    expect(s.components.profile.points).toBe(0);
    expect(s.score).toBe(50);
    expect(scoreSplit(s.components)).toMatchObject({ checked: 50, said: 0 });
    const parts = scoreParts(s.components, "company");
    expect(parts.parts[0]!.facts).toContainEqual({ label: "Verified, so it starts at 50", ok: true });
    expect(parts.steps.filter((x) => x.part === "What the record says")).toEqual([]); // another fact adds no points once verified

    const halfway = await company(); // a person check only: not verified as a company
    const h = await computeScore(db(), halfway.co.id);
    expect(h.score).toBe(14);
    expect(h.components.identity.verified).toBe(false);
    const steps = scoreParts(h.components, "company").steps;
    expect(steps[0]).toMatchObject({ what: "Pass the company check", gain: 36 }); // verifying takes it to 50
    expect(scoreParts(h.components, "company").parts[0]!.facts).toContainEqual({ label: "Starts at 50 once verified", ok: false });

    const person = await company({ individual: true });
    expect((await computeScore(db(), person.co.id)).score).toBe(50);

    // a row counted under rules 2 has no "verified" and is read as it was counted
    const old = (await computeScore(db(), fresh.co.id, 2)).components;
    expect(old.identity.verified).toBeUndefined();
    expect(scoreSplit(old)).toMatchObject({ checked: 20, said: 0 });
    expect(scoreParts(old, "company").parts[0]!.facts.some((f) => /50/.test(f.label))).toBe(false);
  });

  it("the first count under rules 3 is its own history row, with the change in words, never credited to the event", async () => {
    const me = await company({ entity: true });
    const was = (await computeScore(db(), me.co.id, 2));
    await db().updateTable("companies").set({ score: was.score, score_components: JSON.stringify(was.components) }).where("id", "=", me.co.id).execute();
    await db().insertInto("score_history").values({ id: crypto.randomUUID(), company_id: me.co.id, score: was.score, components: JSON.stringify(was.components), cause_event_id: null, at: new Date(Date.now() - 60_000) }).execute();
    expect(was.score).toBe(20);
    await updateCompany({ description: "We build and operate indexers for protocol teams across three chains." }, { actor: me.actor });
    const h = (await recordFor(me.co.handle, me.actor))!.scoreHistory;
    expect(h[0]).toMatchObject({ score: 50, cause_name: null, components: { recomputed: changesSince(2), rules: SCORE_RULES } });
    expect(h[1]).toMatchObject({ score: 25, cause_name: "company.changed" }); // the description's 5, counted under the rules it had
  });

  it("crossing into verified credits the lift to 50 to who they are, in words, so the row's parts add up to its change (W3 close QA)", async () => {
    // @spec §A company record · l.56 (rules 3, Week 3 close QA)
    const me = await company(); // a person check only: 14
    await tx((t) => recomputeScore(t, me.co.id, null));
    const op = await makePerson({ operator: true });
    const checkId = crypto.randomUUID();
    await db().insertInto("identity_checks").values({ id: checkId, company_id: me.co.id, kind: "entity", provider: "manual", state: "started" }).execute();
    shows(await recordResult({ checkId, result: "passed" }, { actor: await actorFor(op.id) }));
    const html = renderToStaticMarkup(createElement(Moves, { r: (await recordFor(me.co.handle, me.actor))!, tz: "UTC" }));
    expect(html).toContain("+36");
    expect(html).toContain("who they are +36: verified, so checks and facts count 50");
    expect(html).not.toContain("who they are +6");
  });
});

describe("rules 3 anti-gaming (Milestones p1 §5; Scope p4 'designed to resist gaming')", () => {
  it("a confirmed job raises delivery only when the posting company is verified, and the poster's verification recounts its holders", async () => {
    await fields();
    const holder = await company(); const poster = await company();
    await settle(poster, holder);
    let s = await computeScore(db(), holder.co.id);
    expect(s.components.delivery).toMatchObject({ points: 0, confirmed: 0, unverified: 1 });
    expect(s.trace.delivery).toMatchObject([{ counted: false }]);
    const op = await makePerson({ operator: true });
    const checkId = crypto.randomUUID();
    await db().insertInto("identity_checks").values({ id: checkId, company_id: poster.co.id, kind: "entity", provider: "manual", state: "started" }).execute();
    shows(await recordResult({ checkId, result: "passed" }, { actor: await actorFor(op.id) }));
    s = await computeScore(db(), holder.co.id);
    expect(s.components.delivery).toMatchObject({ confirmed: 1, unverified: 0 });
    expect(s.components.delivery.points).toBeGreaterThan(0);
    const r = (await recordFor(holder.co.handle, holder.actor))!;
    expect(r.score!.value).toBe(s.score);
    const row = r.scoreHistory.find((x) => x.cause_name === "identity.passed")!;
    expect(row.cause_own).toBe(false);
    expect(causeFor(row.cause_name!, row.cause_data, holder.co.id, row.cause_own)).toBe("an identity check passed at a company they did work for");
  });

  it("a licence is confirmed only by a verified person whose company finished work with its holder, either side; the list offers only those", async () => {
    await fields();
    const holder = await company(); const client = await company(); const stranger = await company();
    const lic = shows(await declareLicence({ kind: "fca", number: "B2-1" }, { actor: holder.actor }));
    expect((await licencesToConfirm(client.p.id, client.co.id)).map((l) => l.id)).not.toContain(lic.licenceId);
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: client.actor })).toMatchObject({ ok: false, code: "no-work-together", says: expect.stringMatching(/finished work with/) });
    await settle(holder, client); // the holder as the client, the confirmer as the worker
    expect((await licencesToConfirm(client.p.id, client.co.id)).map((l) => l.id)).toContain(lic.licenceId);
    expect((await licencesToConfirm(stranger.p.id, stranger.co.id)).map((l) => l.id)).not.toContain(lic.licenceId);
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "no-work-together" });
    expect((await confirmLicence({ licenceId: lic.licenceId }, { actor: client.actor })).ok).toBe(true);
  });
});

describe("each point traceable to the event that earned it (SPEC l.56)", () => {
  it("the breakdown lists the checks, the jobs and their weights; a job the reader may not see is a private job; the figure alone shows none", async () => {
    await fields();
    const me = await company(); const a = await company({ entity: true }); const b = await company({ entity: true });
    const one = await settle(a, me, "Indexer"); const two = await settle(a, me, "Second indexer"); const hidden = await settle(b, me, "Quiet audit");
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", hidden.jobId).execute();
    await tx((t) => recomputeScore(t, me.co.id, null));
    const own = (await recordFor(me.co.handle, me.actor))!.scoreTrace!;
    expect(own.checks).toMatchObject([{ kind: "person" }]);
    expect(own.email).toBeInstanceOf(Date);
    const byCode = (t: typeof own, code: string) => t.delivery.find((x) => x.job?.code === code);
    expect(byCode(own, one.code)).toMatchObject({ k: 1, counted: true, job: { title: "Indexer", other: { handle: a.co.handle } } });
    expect(byCode(own, two.code)).toMatchObject({ k: 2, counted: true });
    expect(byCode(own, hidden.code)).toMatchObject({ k: 1, job: { title: "Quiet audit" } }); // the company reads its own
    const pub = (await recordFor(me.co.handle, null))!.scoreTrace!;
    expect(pub.delivery).toHaveLength(3);
    expect(byCode(pub, one.code)).toBeTruthy();
    expect(byCode(pub, hidden.code)).toBeUndefined();
    const priv = pub.delivery.filter((x) => x.job === null);
    expect(priv).toEqual([{ job: null, counted: true, month: expect.any(Date) }]); // no day and no nth-for-this-client (review W3-close)
    expect(JSON.stringify(pub)).not.toContain("Quiet audit");
    expect(JSON.stringify((await recordFor(me.co.handle, me.actor, "public"))!.scoreTrace)).not.toContain("Quiet audit"); // the stranger preview too
    const poster = (await recordFor(a.co.handle, null))!.scoreTrace!;
    expect(poster.paying).toHaveLength(2);
    expect(poster.paying[0]).toMatchObject({ onTime: false, job: { other: { handle: me.co.handle } } });
    const html = renderToStaticMarkup(createElement(ScoreExplained, { r: (await recordFor(me.co.handle, null))!, tz: "UTC", own: false }));
    expect(html).toContain("The jobs behind it (3)");
    expect(html).toContain("A private job");
    expect(html).toContain("counts 1/2, the 2nd for this client");
    expect(html).toContain("Person identity check passed");
    expect(html).not.toContain("Quiet audit");

    await setScoreDetail({ detail: "score" }, { actor: me.actor });
    expect((await recordFor(me.co.handle, null))!.scoreTrace).toBeNull();
    expect((await recordFor(me.co.handle, me.actor))!.scoreTrace).not.toBeNull();
    const c = (await recordFor(me.co.handle, me.actor))!.score!.components as Components;
    expect(c.delivery.confirmed).toBe(3);
  });
});
