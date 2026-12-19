import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { allowed } from "@/core/authz";
import { post, saveDraft, deleteDraft, edit, withdraw, repost, saveTemplate, postFromTemplate, deleteTemplate } from "../acts/post";
import { saveSearch, deleteSearch } from "../acts/saved";
import { invite } from "../acts/accept";
import { updateSettings } from "@/modules/accounts/acts/settings";
import { market, jobByCode, historyOf, draftsOf, templatesOf } from "../queries";
import { bodyFrom } from "../form";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Audit the bridge contracts", description: "Two contracts, one week.", fieldId: "PR", price: "125000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Report delivered" }, { text: "Findings triaged" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function poster() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "GR", name: "Growth", open: false, hue_solid: "#7bc618", hue_room: "#edf8dd", hue_deep: "#4a760f", position: 9 },
  ]).onConflict((oc) => oc.doNothing()).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("posting", () => {
  it("refuses a job in Introductions, retired to Synergy, where nobody can take it; a raise in Capital is not refused for it", async () => {
    // @spec design/57 "No picker offers them … a worker cannot pick them" (QA 18 Dec E-API1)
    const { actor } = await poster();
    await db().insertInto("fields").values({ id: "IT", name: "Introductions", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 2, retired_to: "synergy", retired_at: new Date() })
      .onConflict((oc) => oc.column("id").doUpdateSet({ open: true, retired_to: "synergy", retired_at: new Date() })).execute();
    expect(await post(body({ fieldId: "IT" }), { actor })).toMatchObject({ ok: false, code: "retired-field", says: expect.stringContaining("Synergy") });
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11, retired_to: "capital", retired_at: new Date() })
      .onConflict((oc) => oc.column("id").doUpdateSet({ retired_to: "capital", retired_at: new Date() })).execute();
    expect(await post(body({ fieldId: "CP" }), { actor })).toMatchObject({ ok: false, code: "capital-locked" }); // its own rule, as before
  });
  it("post writes the job with a code, criteria and terms, and it is on the market at once; refusals name their reason", async () => {
    // @spec §Posting · 1, 2, 3, 4, U1, U2; §The market · U2
    const { p, co, actor } = await poster();
    const out = await post(body(), { actor });
    expect(out.ok).toBe(true);
    if (!out.ok) throw new Error(out.says);
    const { code } = out.shows as { code: string };
    expect(code).toMatch(/^J-PR[A-Z2-9]{5}$/);
    const job = await jobByCode(code, null);
    expect(job).toMatchObject({ state: "open", price: 125000n, currency: "GBP", visibility: "public" });
    expect(job!.criteria.map((c) => c.text)).toEqual(["Report delivered", "Findings triaged"]);
    expect(job!.paymentTerms.hold).toBe("on_accept");
    expect((await market({}, null)).rows.map((r) => r.code)).toContain(code);
    // Figure 9 "Fits my record": a field you have worked in, and never your own job (walkthrough 2026-10-17)
    const taker = await poster();
    expect((await market({ fits: true }, taker.actor)).rows.map((r) => r.code)).not.toContain(code);
    await db().insertInto("company_fields").values([{ company_id: taker.co.id, field_id: "PR", kind: "worked" }, { company_id: co.id, field_id: "PR", kind: "worked" }]).onConflict((oc) => oc.doNothing()).execute();
    expect((await market({ fits: true }, taker.actor)).rows.map((r) => r.code)).toContain(code);
    expect((await market({ fits: true }, actor)).rows.map((r) => r.code)).not.toContain(code);
    expect((await market({ recut: true }, null)).rows.map((r) => r.code)).not.toContain(code); // "Re-cut": only jobs posted again from an earlier one
    await db().updateTable("companies").set({ score_audience: "counterparties" }).where("id", "=", co.id).execute(); // the poster's score on the market follows its audience (§How a record looks · 5)
    expect((await market({}, null)).rows.find((r) => r.code === code)!.poster_score).toBeNull();
    expect((await market({}, actor)).rows.find((r) => r.code === code)!.poster_score).not.toBeNull();
    await db().updateTable("companies").set({ score_audience: "public" }).where("id", "=", co.id).execute();
    expect((await historyOf(job!.id)).map((e) => e.name)).toEqual(["job.posted"]);

    expect(await post(body({ fieldId: "GR" }), { actor })).toMatchObject({ ok: false, code: "field-closed" });
    expect(await post(body({ fieldId: "ZZ" }), { actor })).toMatchObject({ ok: false, code: "bad-field" });
    expect(await post(body({ deadline: new Date(Date.now() - 1000) }), { actor })).toMatchObject({ ok: false, code: "input" });
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: co.id, role: "viewer" }).execute();
    expect(await post(body(), { actor: await actorFor(viewer.id, co.id, "viewer") })).toMatchObject({ ok: false, code: "not-allowed" });
    await db().updateTable("companies").set({ state: "restricted", state_reason: "Two unpaid jobs" }).where("id", "=", co.id).execute();
    const restricted = await post(body(), { actor: await actorFor(p.id, co.id, "owner") });
    expect(restricted.ok).toBe(false);
    if (!restricted.ok) expect(restricted.says).toContain("Two unpaid jobs");
  });

  it("a draft survives and is consumed by posting; the form maps money to minor units", async () => {
    // @spec §Posting · 6, U4
    const { co, actor } = await poster();
    const d = await saveDraft({ body: { title: "Half written", price: "1,250.50" } }, { actor });
    expect(d.ok).toBe(true);
    const draftId = shows(d).draftId;
    expect((await draftsOf(co.id)).map((x) => x.id)).toEqual([draftId]);
    const fd = new FormData();
    for (const [k, v] of Object.entries({ title: "From the draft", fieldId: "PR", price: "1,250.50", currency: "EUR", hold: "on_post", visibility: "members" })) fd.set(k, v);
    fd.append("criteria", "Done"); fd.append("criteria", ""); fd.append("kinds", "fiat"); fd.append("kinds", "usdc");
    const mapped = bodyFrom(fd);
    expect(mapped.price).toBe("125050");
    expect(mapped.criteria).toEqual([{ text: "Done" }]);
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: actor.personId, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute(); // pays in at posting (Take-Rate §8)
    const out = await post({ ...mapped, draftId }, { actor });
    expect(out.ok).toBe(true);
    expect(await draftsOf(co.id)).toEqual([]);
    const job = await jobByCode(shows(out).code, actor);
    expect(job).toMatchObject({ price: 125050n, currency: "EUR", visibility: "members" });
    expect(job!.paymentTerms).toEqual({ hold: "on_post", kinds: ["fiat", "usdc"], upfrontPct: 0 });
  });

  it("edit while open and unheld writes the diff to history; held or withdrawn jobs refuse; only the poster may", async () => {
    // @spec §Posting · 7, 8, U5, U6
    const { actor } = await poster();
    const out = await post(body(), { actor });
    if (!out.ok) throw new Error(out.says);
    const { jobId, code } = out.shows as { jobId: string; code: string };
    const stranger = await poster();
    expect(await edit({ jobId, title: "Hijack" }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    const e = await edit({ jobId, title: "Audit the bridge contracts, v2", price: "130000" }, { actor });
    expect(e.ok).toBe(true);
    const h = await historyOf(jobId);
    expect(h.map((x) => x.name)).toEqual(["job.posted", "job.edited"]);
    expect(Object.keys((h[1]!.data as { changed: object }).changed).sort()).toEqual(["price", "title"]);
    expect((await jobByCode(code, null))!.price).toBe(130000n);
    expect(await edit({ jobId, title: "Audit the bridge contracts, v2" }, { actor })).toMatchObject({ ok: true, says: "Nothing changed." });

    await db().updateTable("jobs").set({ holder_company_id: stranger.co.id, state: "accepted" }).where("id", "=", jobId).execute();
    expect(await edit({ jobId, title: "Too late" }, { actor })).toMatchObject({ ok: false, code: "not-editable" });
    expect(await withdraw({ jobId, reason: "Changed my mind" }, { actor })).toMatchObject({ ok: false, code: "not-open" });
    await db().updateTable("jobs").set({ holder_company_id: null, state: "open" }).where("id", "=", jobId).execute();
    const w = await withdraw({ jobId, reason: "Budget moved" }, { actor });
    expect(w.ok).toBe(true);
    expect((await jobByCode(code, null))).toMatchObject({ state: "withdrawn", withdrawn_reason: "Budget moved" });
    expect((await market({}, null)).rows.map((r) => r.code)).not.toContain(code);
    expect(await withdraw({ jobId, reason: "x again" }, { actor })).toMatchObject({ ok: false, code: "not-open" });
  });

  it("re-post copies a withdrawn job to a new open row linked to the old one, once", async () => {
    // @spec §Posting · 9
    const { actor } = await poster();
    const out = await post(body(), { actor });
    if (!out.ok) throw new Error(out.says);
    const { jobId } = out.shows as { jobId: string };
    expect(await repost({ jobId }, { actor })).toMatchObject({ ok: false, code: "not-repostable" });
    await withdraw({ jobId, reason: "Pause" }, { actor });
    const r = await repost({ jobId }, { actor });
    expect(r.ok).toBe(true);
    const n = await jobByCode(shows(r).code, null);
    expect(n).toMatchObject({ state: "open", reposted_from: jobId, title: "Audit the bridge contracts", price: 125000n });
    expect(n!.criteria.length).toBe(2);
    expect(await repost({ jobId }, { actor })).toMatchObject({ ok: false, code: "already-reposted" });
  });

  it("a template is saved from a job and posts again without retyping", async () => {
    // @spec §Posting · 10, U7
    const { co, actor } = await poster();
    const out = await post(body(), { actor });
    if (!out.ok) throw new Error(out.says);
    const t = await saveTemplate({ jobId: (out.shows as { jobId: string }).jobId, name: "Bridge audit" }, { actor });
    expect(t.ok).toBe(true);
    expect((await templatesOf(co.id)).map((x) => x.name)).toEqual(["Bridge audit"]);
    const again = await postFromTemplate({ templateId: shows(t).templateId, deadline: tomorrow(), price: "99000" }, { actor });
    expect(again.ok).toBe(true);
    const j = await jobByCode(shows(again).code, null);
    expect(j).toMatchObject({ title: "Audit the bridge contracts", price: 99000n, state: "open" });
    expect(j!.criteria.length).toBe(2);
  });

  it("a restricted company re-posts, posts from a template, offers and rewrites nothing; it may still narrow or re-price an open job (24 A-2)", async () => {
    // @spec §Posting · 1, 7, 9, 10; §A job · U1
    const { p, co, actor } = await poster();
    const open = shows(await post(body({ visibility: "public" }), { actor }));
    const gone = shows(await post(body(), { actor }));
    await withdraw({ jobId: gone.jobId, reason: "Pause" }, { actor });
    const t = shows(await saveTemplate({ jobId: open.jobId, name: "Again" }, { actor }));
    const target = await poster();
    await db().updateTable("companies").set({ state: "restricted", state_reason: "Scam posts" }).where("id", "=", co.id).execute();
    const r = await actorFor(p.id, co.id, "owner");
    const rp = await repost({ jobId: gone.jobId }, { actor: r });
    expect(rp).toMatchObject({ ok: false, code: "not-allowed" });
    if (!rp.ok) expect(rp.says).toContain("Scam posts");
    // the job page and My Work draw no Re-post for it; the page prints this sentence where the button was (27 R-4)
    expect(allowed(actor, "job.post", null).ok).toBe(true);
    expect(allowed(r, "job.post", null)).toMatchObject({ ok: false, why: expect.stringContaining("Scam posts. Posting is off") });
    expect(await postFromTemplate({ templateId: t.templateId, deadline: tomorrow() }, { actor: r })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await invite({ jobId: open.jobId, companyId: target.co.id }, { actor: r })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await edit({ jobId: open.jobId, title: "Send your seed phrase" }, { actor: r })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await edit({ jobId: open.jobId, description: "Pay up front" }, { actor: r })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await db().selectFrom("jobs").select("id").where("reposted_from", "=", gone.jobId).execute()).toEqual([]);
    expect(await db().selectFrom("job_invitations").select("id").where("job_id", "=", open.jobId).execute()).toEqual([]);
    expect((await edit({ jobId: open.jobId, visibility: "members", price: "120000" }, { actor: r })).ok).toBe(true); // narrower and cheaper is no new reach
    expect(await edit({ jobId: open.jobId, visibility: "public" }, { actor: r })).toMatchObject({ ok: false, code: "not-allowed" }); // widening is
    expect((await jobByCode(open.code, r))).toMatchObject({ title: "Audit the bridge contracts", visibility: "members", price: 120000n });
  });

  it("a direct offer respects the recipient's contact rule, as a job cut from a conversation does (24 A-4)", async () => {
    // @spec §Posting · 5; §Messages · 6, 7, U1
    const { actor } = await poster();
    const target = await poster();
    await updateSettings({ contactRule: "nobody" }, { actor: target.actor });
    const direct = await post(body({ inviteCompanyId: target.co.id, title: "Click this link" }), { actor });
    expect(direct).toMatchObject({ ok: false, code: "contact-rule" });
    if (!direct.ok) expect(direct.says).toContain("takes messages from nobody right now, so a job cannot be offered to them.");
    const open = shows(await post(body(), { actor }));
    expect(await invite({ jobId: open.jobId, companyId: target.co.id }, { actor })).toMatchObject({ ok: false, code: "contact-rule" });
    await updateSettings({ contactRule: "worked_with" }, { actor: target.actor });
    const w = await invite({ jobId: open.jobId, companyId: target.co.id }, { actor });
    expect(w).toMatchObject({ ok: false, code: "contact-rule" });
    if (!w.ok) expect(w.says).toContain("only from companies they have worked with");
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", target.p.id).where("kind", "=", "job.invited").execute()).toEqual([]);
    await updateSettings({ contactRule: "anyone" }, { actor: target.actor });
    expect((await invite({ jobId: open.jobId, companyId: target.co.id }, { actor })).ok).toBe(true);
    expect((await post(body({ inviteCompanyId: target.co.id }), { actor })).ok).toBe(true);
  });

  it("a job posts only with what 'done' means: post, edit, re-post and template refuse an empty list; a draft stays free (gap P1-12)", async () => {
    // @spec §Posting · L145, L158
    const { actor } = await poster();
    const none = await post(body({ criteria: [] }), { actor });
    expect(none).toMatchObject({ ok: false, code: "input", says: "Say what 'done' means: at least one criterion." });
    expect((await post({ ...body(), criteria: undefined }, { actor })).ok).toBe(false);
    expect((await saveDraft({ body: { title: "No criteria yet" } }, { actor })).ok).toBe(true);
    const out = shows(await post(body(), { actor }));
    expect(await edit({ jobId: out.jobId, criteria: [] }, { actor })).toMatchObject({ ok: false, code: "input" });
    // a job stored before the rule, with none: a re-post and a template from it are refused with the words, never a fault
    await db().updateTable("jobs").set({ criteria: JSON.stringify([]) }).where("id", "=", out.jobId).execute();
    const t = shows(await saveTemplate({ jobId: out.jobId, name: "Empty criteria" }, { actor }));
    expect(await postFromTemplate({ templateId: t.templateId, deadline: tomorrow() }, { actor })).toMatchObject({ ok: false, code: "input", says: "Say what 'done' means: at least one criterion." });
    // an edit that leaves the stored empty list in place says what is missing (review 23 R-5); the edit form always posts the criteria field
    expect(await edit({ jobId: out.jobId, deadline: new Date(Date.now() + 2 * 86400_000) }, { actor })).toMatchObject({ ok: false, code: "input", says: "Say what 'done' means: at least one criterion." });
    await withdraw({ jobId: out.jobId, reason: "Rewriting it" }, { actor });
    expect(await repost({ jobId: out.jobId }, { actor })).toMatchObject({ ok: false, code: "input" });
    // re-post takes criteria, so such a job can go out again (review 23 R-5)
    const again = shows(await repost({ jobId: out.jobId, criteria: [{ text: "Report delivered" }] }, { actor }));
    expect((await jobByCode(again.code, actor))!.criteria).toEqual([{ text: "Report delivered" }]);
  });

  it("a removal says what happened, a draft of another company is not 'saved', and a job joins only a project of the poster's", async () => {
    // @spec §Every screen · 6 (third audit, SHOULD 1 and 2)
    const { actor } = await poster(); const other = await poster();
    const out = shows(await post(body(), { actor }));
    const t = shows(await saveTemplate({ jobId: out.jobId, name: "Once" }, { actor })) as { templateId: string };
    expect(await deleteTemplate({ templateId: t.templateId }, { actor })).toMatchObject({ ok: true, says: "Template removed." });
    expect(await deleteTemplate({ templateId: t.templateId }, { actor })).toMatchObject({ ok: true, says: "That template was already gone." });
    const d = shows(await saveDraft({ body: { title: "Mine" } }, { actor })) as { draftId: string };
    expect(await saveDraft({ draftId: d.draftId, body: { title: "Theirs now" } }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await draftsOf((await poster()).co.id)).length).toBe(0);
    await db().insertInto("projects").values({ id: "01a13d00-0000-7000-8000-000000000001", code: "P-TEST001", company_id: other.co.id, title: "Not yours", objective: "" }).onConflict((oc) => oc.doNothing()).execute();
    expect(await post({ ...body(), projectId: "01a13d00-0000-7000-8000-000000000001" }, { actor })).toMatchObject({ ok: false, code: "not-yours" });
  });
});

describe("market", () => {
  it("one query: visibility, filters, search, sort and paging", async () => {
    // @spec §The market · 1, 2, 3, 4, U1, U5; §Security · U7
    const { actor } = await poster();
    // every job in this test carries one rare word so the other tests' rows stay out of the counts
    const tag = `zq${Date.now().toString(36)}`;
    const m = (params: Parameters<typeof market>[0], v: Parameters<typeof market>[1]) => market({ ...params, q: params.q ? `${tag} ${params.q}` : tag }, v);
    const codes: string[] = [];
    for (const [i, over] of [
      { title: "Alpha indexer", price: "10000" }, { title: "Beta bridge", price: "50000", visibility: "members" }, { title: "Gamma keeper", price: "30000", deadline: new Date(Date.now() + 3600_000) },
      { title: "Delta relay", price: "20000", paymentTerms: { hold: "none", kinds: ["usdc"], upfrontPct: 0 } },
    ].entries()) {
      const out = await post(body({ ...over, description: `${tag} job number ${i}` }), { actor });
      codes.push(shows(out).code);
    }
    const guest = (await m({}, null)).rows.map((r) => r.title);
    expect(guest).not.toContain("Beta bridge");
    expect(guest).toContain("Alpha indexer");
    const member = await makePerson();
    const signedIn = (await m({}, await actorFor(member.id))).rows.map((r) => r.title);
    expect(signedIn).toContain("Beta bridge");
    expect((await m({ q: "keeper" }, null)).rows.map((r) => r.title)).toEqual(["Gamma keeper"]);
    expect((await m({ priceMin: 15000n, priceMax: 35000n }, null)).rows.map((r) => r.title).sort()).toEqual(["Delta relay", "Gamma keeper"]);
    expect((await m({ paymentKind: "usdc" }, null)).rows.map((r) => r.title)).toEqual(["Delta relay"]);
    expect((await m({ dueBefore: new Date(Date.now() + 7200_000) }, null)).rows.map((r) => r.title)).toEqual(["Gamma keeper"]);
    expect((await m({ sort: "price_asc" }, null)).rows.map((r) => Number(r.price))).toEqual([10000, 20000, 30000]);
    const p1 = await m({ sort: "price_asc", limit: 2 }, null);
    expect(p1.rows.length).toBe(2);
    expect(p1.nextCursor).toBe(p1.rows[1]!.id);
    const p2 = await m({ sort: "price_asc", limit: 2, cursor: p1.nextCursor! }, null);
    expect(p2.rows.map((r) => r.title)).toEqual(["Gamma keeper"]);
    expect(p2.nextCursor).toBeNull();
    expect(await jobByCode(codes[1]!, null)).toBeNull();
    expect((await jobByCode(codes[1]!, actor))?.viewerIsPoster).toBe(true);
  });
});

describe("discarding a draft and a saved search (26 Q-24)", () => {
  it("each removes only the company's own row, says when it was already gone, and refuses a viewer", async () => {
    // GUIDELINES §66: what it writes and each refusal
    const { co, actor } = await poster(); const other = await poster();
    const viewer = await actorFor(actor.personId, co.id, "viewer");
    const d = shows(await saveDraft({ body: { title: "Half written" } }, { actor })) as { draftId: string };
    expect(await deleteDraft({ draftId: d.draftId }, { actor: viewer })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await deleteDraft({ draftId: d.draftId }, { actor: other.actor })).toMatchObject({ ok: true, says: "That draft was already gone." }); // another company's id deletes nothing
    expect(await draftsOf(co.id)).toHaveLength(1);
    expect(await deleteDraft({ draftId: d.draftId }, { actor })).toMatchObject({ ok: true, says: "Draft discarded." });
    expect(await draftsOf(co.id)).toHaveLength(0);
    expect(await deleteDraft({ draftId: d.draftId }, { actor })).toMatchObject({ ok: true, says: "That draft was already gone." });
    const sId = (shows(await saveSearch({ name: "Bridges", params: { q: "bridge" } }, { actor })) as { searchId: string }).searchId;
    expect(await deleteSearch({ searchId: sId }, { actor: viewer })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await deleteSearch({ searchId: sId }, { actor: other.actor })).ok).toBe(true);
    expect(await db().selectFrom("saved_searches").select("id").where("id", "=", sId).execute()).toHaveLength(1); // not theirs to remove
    expect(await deleteSearch({ searchId: sId }, { actor })).toMatchObject({ ok: true, says: "Search removed." });
    expect(await db().selectFrom("saved_searches").select("id").where("id", "=", sId).execute()).toHaveLength(0);
  });
});


describe("live QA 15 Dec", () => {
  it("a checklist of 21 lines is refused in a plain sentence; 20 lines are posted (Q15-16)", async () => {
    // @spec QA 15 Dec Q15-16 · JC-08c; §Posting · U2
    const { actor } = await poster();
    const lines = (n: number) => Array.from({ length: n }, (_, i) => ({ text: `Line ${i + 1}` }));
    expect(await post(body({ criteria: lines(21) }), { actor })).toMatchObject({ ok: false, says: "A checklist holds at most 20 lines." });
    expect((await post(body({ criteria: lines(20) }), { actor })).ok).toBe(true);
  });
});
