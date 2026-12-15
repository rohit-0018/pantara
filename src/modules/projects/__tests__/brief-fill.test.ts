// @spec client 2026-12-07 · Venture brief: filled in from the project's bricks; shown to invited members at once (design/39)
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import "../events";
import { create, inviteCompany, respondToInvite } from "../acts/project";
import { editVentureBrief, decideVentureBrief } from "../acts/venture-brief";
import { fillVentureBrief } from "../acts/brief-fill";
import { briefForMember, ventureBriefOf } from "../venture-queries";
import { parseFill, suggestionsOf, unreadPieces } from "../brief-fill";
import type { VentureBrief } from "../venture";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));
async function company(plan: "operator" | "house" = "operator") { const p = await makePerson(); const co = await makeCompany(p.id, { plan }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
type Co = Awaited<ReturnType<typeof company>>;
const project = async (me: Co) => shows(await create({ title: "Budget app", objective: "A budgeting app for students", jobIds: [] }, { actor: me.actor })).id as string;
async function piece(me: Co, projectId: string, title: string, body: string, state = "done") {
  const planId = uuidv7(), id = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: me.co.id, person_id: me.p.id, project_id: projectId, objective: "A budgeting app for students", rows: JSON.stringify([]) }).execute();
  await db().insertInto("studio_ai_works").values({ id, plan_id: planId, seq: 1, company_id: me.co.id, person_id: me.p.id, kind: "text", title, body, state, finished_at: new Date() }).execute();
  return id;
}
/** Answers with these changes and keeps what it was asked. */
function model(answer: unknown) {
  const asked: ConverseRequest[] = [];
  setEngineForTests({ name: "claude", converse: async (r: ConverseRequest) => { asked.push(r); return { outcome: "answered", text: typeof answer === "string" ? answer : "```json\n" + JSON.stringify(answer) + "\n```" }; } } as unknown as DecisionEngine);
  return asked;
}
const price = (credits: number) => db().insertInto("credit_prices").values({ kind: "answer_doc", credits }).onConflict((oc) => oc.column("kind").doUpdateSet({ credits })).execute();
const spent = async (c: Co) => Number((await db().selectFrom("credit_ledger").select((eb) => eb.fn.sum<number>("delta").as("n")).where("company_id", "=", c.co.id).where("reason", "in", ["spend:answer_doc", "refund:answer_doc"]).executeTakeFirstOrThrow()).n ?? 0);
const RESEARCH = "Students who live on a maintenance loan are the audience. The launch city is Leeds, agreed with the owner. Interviews covered forty students.";

describe("filling the brief from the project", () => {
  it("reads the finished pieces and leaves suggestions with the piece named; nothing is written until the owner accepts", async () => {
    const me = await company(); await price(5); const id = await project(me);
    const work = await piece(me, id, "Audience research", RESEARCH); await piece(me, id, "Half made", "never read, it did not finish at all, whatever it says", "failed");
    const asked = model({ changes: [{ section: "audience", body: "Students living on a maintenance loan.", piece: 1 }, { section: "decision", body: "Launch in Leeds first." }, { section: "brand_name", body: "Penny" }] });
    expect(await unreadPieces(id, me.co.id)).toBe(1);
    const r = await fillVentureBrief({ projectId: id }, { actor: me.actor });
    expect(r).toMatchObject({ ok: true, says: expect.stringContaining("2 suggestions wait for your yes: audience, decisions made.") });
    expect(asked[0]!.message).toContain("[Piece 1] Audience research"); expect(asked[0]!.message).toContain("Leeds"); expect(asked[0]!.message).not.toContain("never read");
    const own = (await ventureBriefOf(id, me.actor))!;
    expect(own.brief.audience).toBeNull();
    expect(own.proposals.map((p) => [p.section, p.why, p.source])).toEqual(expect.arrayContaining([["audience", 'From "Audience research".', "ai_work"], ["decision", null, "studio"]]));
    expect((await db().selectFrom("venture_brief_proposals").select("source_id").where("section", "=", "audience").where("project_id", "=", id).executeTakeFirstOrThrow()).source_id).toBe(work);
    expect(await spent(me)).toBe(-5); expect(await unreadPieces(id, me.co.id)).toBe(0);
    await decideVentureBrief({ proposalId: own.proposals.find((p) => p.section === "audience")!.id, accept: true }, { actor: me.actor });
    expect((await ventureBriefOf(id, me.actor))!.brief.audience).toBe("Students living on a maintenance loan.");
  });
  it("costs nothing when it finds nothing new, cannot be read, or there is no model; a dismissed change does not come back", async () => {
    const me = await company(); await price(5); const id = await project(me); await piece(me, id, "Audience research", RESEARCH);
    const same = { changes: [{ section: "audience", body: "Students on a loan" }] };
    model(same); await fillVentureBrief({ projectId: id }, { actor: me.actor });
    await decideVentureBrief({ proposalId: (await ventureBriefOf(id, me.actor))!.proposals[0]!.id, accept: false }, { actor: me.actor });
    const asked = model({ changes: [{ section: "audience", body: "students, on a loan." }] });
    expect(await fillVentureBrief({ projectId: id }, { actor: me.actor })).toMatchObject({ ok: false, code: "nothing-new", says: expect.stringContaining("No credit was taken") });
    expect(asked[0]!.message).toContain("The owner said no to these");
    model("Sorry, I cannot."); expect(await fillVentureBrief({ projectId: id }, { actor: me.actor })).toMatchObject({ ok: false, code: "cannot-read" });
    expect(await spent(me)).toBe(-5); // the first fill only
    setEngineForTests({ name: "rules" } as unknown as DecisionEngine); expect(await fillVentureBrief({ projectId: id }, { actor: me.actor })).toMatchObject({ ok: false, code: "no-model" });
  });
  it("is the project's own company's alone, and reads no other company's work", async () => {
    const me = await company(), other = await company(); const id = await project(me); const theirs = await project(other); await piece(other, theirs, "Secret research", "A secret plan that belongs to another company entirely.");
    const asked = model({ changes: [{ section: "what", body: "A budgeting app." }] });
    expect((await fillVentureBrief({ projectId: id }, { actor: other.actor })).ok).toBe(false); expect(asked).toHaveLength(0);
    await fillVentureBrief({ projectId: id }, { actor: me.actor }); expect(asked[0]!.message).not.toContain("Secret");
  });
  it("keeps only what fits: one change a section, within its length, nothing the brief says or that waits, every new decision at once", () => {
    const b: VentureBrief = { what: "A budgeting app.", audience: null, positioning: null, brandName: null, voice: null, decisions: [{ text: "iOS first", at: "" }], links: [], shared: [], updatedAt: null, instructions: null };
    const c = (section: string, body: string) => ({ section, body });
    const out = suggestionsOf([c("what", "a budgeting app"), c("voice", "Plain"), c("voice", "Warm"), c("audience", "x".repeat(1501)), c("positioning", "Cheaper"), c("decision", "iOS first."), ...Array.from({ length: 8 }, (_, i) => c("decision", `Choice ${i}`)), c("links", "https://x")], b,
      [{ section: "positioning", body: "Faster", state: "proposed" }], []);
    expect(out.map((s) => `${s.section}:${s.body}`)).toEqual(["voice:Plain", ...Array.from({ length: 8 }, (_, i) => `decision:Choice ${i}`)]);
    expect(parseFill("no json")).toBeNull(); expect(parseFill('{"changes":"x"}')).toBeNull(); expect(parseFill('Here: {"changes":[]}')).toEqual([]);
  });
  it("takes a reworded repeat for the same suggestion, so filling again with nothing new costs nothing", () => {
    // @spec tester 2026-12-12 #4: Fill in charged every time for the same suggestions in other words
    const b: VentureBrief = { what: "A budgeting app for freelancers who are paid late.", audience: null, positioning: null, brandName: null, voice: null, decisions: [{ text: "Launch on iOS before the web version", at: "" }], links: [], shared: [], updatedAt: null, instructions: null };
    const c = (section: string, body: string) => ({ section, body });
    const kept = [{ section: "audience", body: "Freelance designers and developers in the UK who wait on invoices.", state: "dismissed" }];
    expect(suggestionsOf([c("what", "A budgeting app for freelancers who get paid late"), c("audience", "UK freelance designers and developers who wait on their invoices"),
      c("decision", "Launch on iOS before the web version.")], b, kept, [])).toEqual([]);
    // a real change of words is still a suggestion
    expect(suggestionsOf([c("audience", "Small bakeries in Leeds that sell online")], b, [{ section: "audience", body: "Small bakeries in London that sell online", state: "dismissed" }], [])).toHaveLength(1);
  });
});

describe("a refill after every suggestion is decided", () => {
  it("takes a decision that restates or adds detail to what the brief says for nothing new, and keeps one that settles something new", () => {
    // @spec QA 2026-12-14 #48 · each refill found 1-2 overlapping decisions and charged 5 credits
    const b: VentureBrief = { what: "Dependable, scheduled coffee for home.", audience: "Busy professionals in Bengaluru who drink coffee at home.", positioning: null, brandName: null, voice: null,
      decisions: [{ text: "Launch in Bengaluru first.", at: "" }, { text: "A waitlist page runs first, so demand can be read before money goes into the store, packaging or ads.", at: "" }], links: [], shared: [], updatedAt: null, instructions: null };
    const d = (body: string) => ({ section: "decision", body });
    expect(suggestionsOf([d("Each waitlist sign-up is stored with its Bengaluru area, plan preference and brew method, so the team can read demand before spending on the store, packaging or ads."),
      d("Busy Bengaluru professionals get their coffee at home, launched in Bengaluru first.")], b, [], [])).toEqual([]);
    expect(suggestionsOf([d("Subscriptions ship every two weeks from the Mysuru roastery by courier.")], b, [], [])).toHaveLength(1);
    expect(suggestionsOf([d("Coffee for busy professionals ships weekly to home in Bengaluru.")], b, [], [])).toHaveLength(1); // a new fact in the brief's own words
  });
  it("brings every new decision in one fill, up to the brief's room for 30", () => {
    const b: VentureBrief = { what: null, audience: null, positioning: null, brandName: null, voice: null, decisions: Array.from({ length: 29 }, (_, i) => ({ text: `Decided ${i}`, at: "" })), links: [], shared: [], updatedAt: null, instructions: null };
    expect(suggestionsOf(["Alpha", "Beta", "Gamma"].map((body) => ({ section: "decision", body })), b, [], [])).toEqual([expect.objectContaining({ body: "Alpha" })]);
  });
});

describe("the brief for an invited company", () => {
  it("is read from the invitation on, shared sections only and as they are now, and no longer once it leaves", async () => {
    const me = await company(), guest = await company(), stranger = await company(); const id = await project(me);
    await editVentureBrief({ projectId: id, what: "A budgeting app.", decisions: ["No ads"] }, { actor: me.actor });
    expect(await briefForMember(id, guest.actor)).toBeNull();
    shows(await inviteCompany({ projectId: id, companyId: guest.co.id, part: "Design" }, { actor: me.actor }));
    const keys = async () => (await briefForMember(id, guest.actor))?.sections.map((s) => [s.key, s.text]);
    expect(await keys()).toEqual([["what", "A budgeting app."]]); // invited, not joined yet; the decisions are not shared
    await respondToInvite({ projectId: id, decision: "join" }, { actor: guest.actor });
    await editVentureBrief({ projectId: id, what: "A budgeting app for students." }, { actor: me.actor });
    expect(await keys()).toEqual([["what", "A budgeting app for students."]]);
    expect(await briefForMember(id, stranger.actor)).toBeNull(); expect(await briefForMember(id, null)).toBeNull();
    await db().updateTable("project_members").set({ state: "left" }).where("project_id", "=", id).execute();
    expect(await briefForMember(id, guest.actor)).toBeNull();
  });
});
