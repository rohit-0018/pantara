// @spec Checklist 32 — "Templates are stored as data, not code. Each template shows what the founder's answers changed. Templates get better
// as real projects finish." Why: adding a new industry should need no developer time.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
import "@/modules/studio/events";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import type { Question } from "@/core/ports/engine";
import { decompose } from "../acts/plan";
import { templateFromPlan, editTemplate } from "../acts/platform-templates";
import { templateChanges, opsTemplate, opsTemplates } from "../template-queries";
import { questionsToText, questionsFromText } from "../template-text";
import { learnedOf, withLearned, learnedSource, LEARN_AFTER } from "../template-learning";
import { TemplateChanges, fittedLine } from "../ui/TemplateChanges";
import type { TemplateRow } from "../template-row";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&rsquo;|&#x27;/g, "'").replace(/&ldquo;|&rdquo;|&quot;|“|”/g, "\"").replace(/\s+/g, " ");
const ROWS: TemplateRow[] = [ // as cut_templates stores them: whole pounds
  { seq: 1, typeCode: "GAP", gap: true, field: "GN", title: "Rent a small unit", dependsOn: [], phase: "ground", estimate: 3000 },
  { seq: 2, typeCode: "GAP", gap: true, field: "CT", title: "Fit out the salon", dependsOn: [1], phase: "build", estimate: 8000 },
  { seq: 3, typeCode: "GAP", gap: true, field: "GN", title: "Buy grooming tables and dryers", dependsOn: [1], phase: "build" },
  { seq: 4, typeCode: "GAP", gap: true, field: "GN", title: "Opening day flyers", dependsOn: [2], phase: "ship", estimate: 200 },
];
const QUESTIONS: Question[] = [
  { id: "have", ask: "What do you already have?", why: "Anything already done comes off the plan.", multi: true, options: [
    { value: "none", label: "Nothing yet, start from zero" }, { value: "unit", label: "A unit already rented", drop: [1] }, { value: "kit", label: "The tables and dryers", drop: [3] }] },
  { id: "mobile", ask: "A salon, or a van that comes to the house?", options: [
    { value: "salon", label: "A salon" }, { value: "van", label: "A van", drop: [1, 2], add: [{ seq: 101, typeCode: "GAP", gap: true, field: "GN", title: "Buy and fit out a grooming van", dependsOn: [], phase: "build" }] }] },
];

async function operator() {
  const p = await makePerson({ operator: true }); const co = await makeCompany(p.id, { plan: "house" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function template(label: string, extra: Record<string, unknown> = {}) {
  await db().insertInto("cut_templates").values({ label, title: "Open a dog grooming salon", field_id: "GN", matches: ["grooming", "dog"], rows: JSON.stringify(ROWS), questions: JSON.stringify(QUESTIONS), confidence: "0.8", ...extra }).execute();
}

describe("questions as plain lines (Checklist 32: no developer time)", () => {
  it("reads back exactly what it writes, for every starter template the release ships", () => {
    for (const t of STARTER_TEMPLATES) {
      const qs = t.questions as Question[];
      const read = questionsFromText(questionsToText(qs), t.rows, qs);
      expect(read, t.label).toEqual({ questions: qs });
    }
  });
  it("writes a question an operator can read, and says which line is wrong and why", () => {
    expect(questionsToText(QUESTIONS)).toBe([
      "What do you already have? (several) {have}", "  Why: Anything already done comes off the plan.", "  - [none] Nothing yet, start from zero", "  - [unit] A unit already rented · drops 1", "  - [kit] The tables and dryers · drops 3", "",
      "A salon, or a van that comes to the house? {mobile}", "  - [salon] A salon", "  - [van] A van · drops 1, 2 · adds Buy and fit out a grooming van (GN)"].join("\n"));
    expect(questionsFromText("Do you drive?\n  - [no] No\n  - [yes] Yes · drops 9", ROWS)).toEqual({ problem: { line: 3, says: "\"drops 9\": the template has no job 9." } });
    expect(questionsFromText("Do you drive?\n  - [no] No", ROWS)).toMatchObject({ problem: { says: expect.stringMatching(/needs at least two answers/) } });
    expect(questionsFromText("  - [no] No", ROWS)).toMatchObject({ problem: { line: 1 } });
    expect(questionsFromText("Do you drive?\n  - No\n  - Yes · adds Van (ZZ)", ROWS, [], new Set(["GN"]))).toMatchObject({ problem: { says: "\"Van (ZZ)\": ZZ is not an open field." } });
    // a new question gets an id from its words, an answer a value from its label
    expect(questionsFromText("Do you drive?\n  - No\n  - Yes, a van · adds Van insurance (GN)", ROWS)).toEqual({ questions: [{ id: "do-you-drive", ask: "Do you drive?", options: [{ value: "no", label: "No" }, { value: "yes-a-van", label: "Yes, a van", add: [{ seq: 101, title: "Van insurance", field: "GN", typeCode: "GAP", dependsOn: [], gap: true }] }] }] });
  });
});

describe("an operator keeps the templates (Checklist 32)", () => {
  it("makes a new industry's template from a plan in their own Studio, on the Templates row at once, and the seed leaves it alone", async () => {
    const { p, co, actor } = await operator();
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a dog grooming salon in Leeds", state: "draft",
      rows: JSON.stringify(ROWS.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.field, typeCode: null, price: r.estimate ? String(r.estimate * 100) : null, currency: "GBP", criteria: ["Done"], scope: "x", phase: r.phase, dependsOn: r.dependsOn }))) }).execute();
    const out = shows(await templateFromPlan({ planId, title: "Open a dog grooming salon" }, { actor })) as { label: string };
    expect(out.label).toBe("starter-open-a-dog-grooming-salon");
    const t = await db().selectFrom("cut_templates").selectAll().where("label", "=", out.label).executeTakeFirstOrThrow();
    expect(t).toMatchObject({ source: "platform", company_id: null, field_id: "GN" });
    expect(t.edited_at).not.toBeNull();
    expect((t.rows as TemplateRow[]).map((r) => [r.seq, r.title, r.estimate ?? null])).toEqual([[1, "Rent a small unit", 3000], [2, "Fit out the salon", 8000], [3, "Buy grooming tables and dryers", null], [4, "Opening day flyers", 200]]);
    expect(t.matches).toEqual(expect.arrayContaining(["grooming", "salon"]));
    // the same name twice is refused; another company's plan is not the operator's to read
    expect(await templateFromPlan({ planId, title: "Open a dog grooming salon" }, { actor })).toMatchObject({ ok: false, code: "label-taken" });
    const other = await makePerson(); const oc = await makeCompany(other.id); const theirs = uuidv7();
    await db().insertInto("studio_plans").values({ id: theirs, company_id: oc.id, person_id: other.id, objective: "Theirs", state: "draft", rows: "[]" }).execute();
    expect(await templateFromPlan({ planId: theirs, title: "Somebody else's plan" }, { actor })).toMatchObject({ ok: false, code: "not-found" });
    // a member who is not an operator cannot make one
    const m = await makePerson(); const mc = await makeCompany(m.id);
    expect(await templateFromPlan({ planId, title: "Open a dog grooming salon two" }, { actor: await actorFor(m.id, mc.id) })).toMatchObject({ ok: false });
    // it is listed for operators, marked as changed
    expect((await opsTemplates()).find((x) => x.label === out.label)).toMatchObject({ jobs: 4, questions: 0, starter: true, plans: 0, finished: 0 });
  });

  // @spec QA 17 Dec E3 · a template's estimates are pounds; a price in another currency is left for the operator to set, and the act says so
  it("makes a template from a plan priced in euros without passing euros off as pounds", async () => {
    const { p, co, actor } = await operator();
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a dog grooming salon in Lyon", state: "draft",
      rows: JSON.stringify(ROWS.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.field, typeCode: null, price: r.estimate ? String(r.estimate * 100) : null, currency: r.seq === 4 ? "GBP" : "EUR", criteria: ["Done"], scope: "x", phase: r.phase, dependsOn: r.dependsOn }))) }).execute();
    const out = await templateFromPlan({ planId, title: "Open a dog grooming salon in France" }, { actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("2 jobs were priced in EUR, not pounds, so they have no estimate") });
    const t = await db().selectFrom("cut_templates").select("rows").where("label", "=", "starter-open-a-dog-grooming-salon-in-france").executeTakeFirstOrThrow();
    expect((t.rows as TemplateRow[]).map((r) => [r.seq, r.estimate ?? null])).toEqual([[1, null], [2, null], [3, null], [4, 200]]);
  });

  it("changes a template's jobs and questions as plain lines; a bad line is refused with the line and why", async () => {
    const { actor } = await operator();
    await template("groom-edit");
    const rows = ROWS.map((r) => ({ seq: r.seq, title: r.title, phase: r.phase, price: r.estimate ? String(r.estimate) : "" }));
    const lines = questionsToText(QUESTIONS);
    const out = await editTemplate({ label: "groom-edit", title: "Open a dog grooming salon", matches: "grooming, dog, groomer", rows: [{ ...rows[0]!, title: "Rent a small high-street unit", price: "3500" }, rows[1]!, { ...rows[2]!, remove: true }, rows[3]!],
      add: { title: "Grooming insurance", field: "GN", phase: "ground", price: "450" }, questions: lines.replace(" · drops 3", "") }, { actor });
    expect(out).toMatchObject({ ok: true });
    const t = await db().selectFrom("cut_templates").select(["rows", "questions", "matches", "edited_at"]).where("label", "=", "groom-edit").executeTakeFirstOrThrow();
    expect((t.rows as TemplateRow[]).map((r) => [r.seq, r.title, r.estimate ?? null])).toEqual([[1, "Rent a small high-street unit", 3500], [2, "Fit out the salon", 8000], [4, "Opening day flyers", 200], [5, "Grooming insurance", 450]]);
    expect(t.matches).toEqual(["grooming", "dog", "groomer"]);
    expect(t.edited_at).not.toBeNull();
    expect((t.questions as Question[])[0]!.options.map((o) => o.drop ?? [])).toEqual([[], [1], []]);
    expect((t.questions as Question[])[1]!.options[1]!.add![0]).toMatchObject({ seq: 101, title: "Buy and fit out a grooming van" });
    // a question still dropping the removed job is refused, with the line
    expect(await editTemplate({ label: "groom-edit", title: "Open a dog grooming salon", rows: [], questions: lines }, { actor })).toMatchObject({ ok: false, code: "questions", says: expect.stringMatching(/^Questions, line 5: "drops 3": the template has no job 3\.$/) });
    // a company's own trade is not a platform template
    expect(await editTemplate({ label: "nope", title: "Open a dog grooming salon", rows: [] }, { actor })).toMatchObject({ ok: false, code: "not-found" });
    // the page reads the questions back as the lines that were saved
    expect((await opsTemplate("groom-edit"))!.questionsText).toBe(lines.replace(" · drops 3", ""));
  });
});

describe("what the founder's answers changed (Checklist 32)", () => {
  it("a plan cut from a template's questions shows each answer and the jobs it left out or added, on the plan and the project", async () => {
    await template("groom-fit");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const { planId } = shows(await decompose({ objective: "Open a dog grooming salon.\nBased in Leeds.", template: "groom-fit", __answers: { have: ["kit"], mobile: "van" } }, { actor })) as { planId: string };
    const fitted = (await templateChanges(planId, co.id))!;
    expect(fitted).toMatchObject({ label: "groom-fit", title: "Open a dog grooming salon" });
    expect(fitted.answers).toEqual([
      { ask: "What do you already have?", said: "The tables and dryers", dropped: ["Buy grooming tables and dryers"], added: [] },
      { ask: "A salon, or a van that comes to the house?", said: "A van", dropped: ["Rent a small unit", "Fit out the salon"], added: ["Buy and fit out a grooming van"] },
    ]);
    expect(fittedLine([fitted])).toBe("\"Open a dog grooming salon\" · 2 answers, 4 jobs changed");
    const html = text(renderToStaticMarkup(<TemplateChanges items={[fitted]} />));
    expect(html).toContain("From the template \"Open a dog grooming salon\" , fitted to your answers:");
    expect(html).toContain("A van Left out: Rent a small unit · Fit out the salon. Added: Buy and fit out a grooming van");
    // another company never reads it
    const o = await makePerson(); const oc = await makeCompany(o.id);
    expect(await templateChanges(planId, oc.id)).toBeNull();
  });

  // @spec QA 17 Dec E4 · design/32 "kept where the plan is": an operator's later edit does not rewrite what an older plan's answers changed
  it("keeps what the member was asked and picked when the template is edited later", async () => {
    await template("groom-kept");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const { planId } = shows(await decompose({ objective: "Open a dog grooming salon.", template: "groom-kept", __answers: { have: ["kit"], mobile: "van" } }, { actor })) as { planId: string };
    const before = (await templateChanges(planId, co.id))!;
    const { actor: op } = await operator();
    const lines = questionsToText(QUESTIONS).replace("[van] A van", "[van] A grooming van").split("\n\n")[1]!;
    expect(await editTemplate({ label: "groom-kept", title: "Open a dog grooming parlour", rows: ROWS.map((r) => ({ seq: r.seq, title: r.seq === 2 ? "Fit out the parlour" : r.title, price: r.estimate ? String(r.estimate) : "" })), questions: lines }, { actor: op })).toMatchObject({ ok: true });
    expect(await templateChanges(planId, co.id)).toEqual(before);
    expect(before.answers).toHaveLength(2);
    expect(before.answers[1]).toMatchObject({ said: "A van", dropped: ["Rent a small unit", "Fit out the salon"] });
  });
});

describe("templates get better as real projects finish (Checklist 32)", () => {
  it("each confirmed job from a template's plan is kept against the template's job; from the third, the next plan prices from them", async () => {
    await template("groom-learn");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const holder = await makePerson(); const hc = await makeCompany(holder.id);
    const finish = async (title: string, price: number, days: number, field = "CT") => {
      const jobId = uuidv7(), planId = uuidv7();
      await db().insertInto("jobs").values({ id: jobId, code: `J-TL${jobId.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: co.id, holder_company_id: hc.id, title, field_id: field, price, currency: "GBP", state: "confirmed", posted_at: new Date(),
        accepted_at: new Date(Date.now() - days * 86_400_000), confirmed_at: new Date() }).execute();
      await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Grooming", state: "posted", template_label: "groom-learn",
        rows: JSON.stringify([{ seq: 1, title, fieldId: field, typeCode: null, price: String(price), currency: "GBP", criteria: ["Done"], dependsOn: [], postedJobId: jobId }]) }).execute();
      await tx((t) => emitEvent(t, actor, { name: "job.confirmed", subjectType: "job", subjectId: jobId }));
      return jobId;
    };
    const first = await finish("Fit out the salon", 600000, 10);
    await tx((t) => emitEvent(t, actor, { name: "job.confirmed", subjectType: "job", subjectId: first })); // kept once
    await finish("Fit out the salon", 700000, 14);
    await finish("Rename by hand: not the template's", 100, 1, "GN"); // a job the template never had is not its outcome
    const outs = await db().selectFrom("cut_template_outcomes").select(["row_title", "price", "days"]).where("label", "=", "groom-learn").orderBy("price").execute();
    expect(outs.map((o) => [o.row_title, String(o.price), Number(o.days)])).toEqual([["Fit out the salon", "600000", 10], ["Fit out the salon", "700000", 14]]);

    // two finished: the template's own estimate still stands
    const cut = async () => {
      const { planId } = shows(await decompose({ objective: "Open a dog grooming salon", template: "groom-learn", __answers: {} }, { actor })) as { planId: string };
      return ((await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow()).rows as { title: string; price: string | null; priceSource?: string | null }[]).find((r) => r.title === "Fit out the salon")!;
    };
    expect(await cut()).toMatchObject({ price: "800000" });
    await finish("Fit out the salon", 650000, 12);
    // three: the middle of what they cost, and it says where the price came from
    expect(await cut()).toMatchObject({ price: "650000", priceSource: "3 finished projects on this template" });
    const page = (await opsTemplate("groom-learn"))!;
    expect(page.rows.find((r) => r.title === "Fit out the salon")!.finished).toEqual([{ n: 3, p50: "650000", currency: "GBP", days: 12, counts: true }]);
    expect((await opsTemplates()).find((t) => t.label === "groom-learn")).toMatchObject({ finished: 3 });
  });

  it("an official fee is never replaced; fewer than three finished change nothing", () => {
    const learned = learnedOf([1, 2, 3].map((i) => ({ row_title: "Register the business", currency: "GBP", price: 9000 + i, days: 1 })).concat([{ row_title: "Flyers", currency: "GBP", price: 5, days: 1 }]));
    const rows: TemplateRow[] = [
      { seq: 1, typeCode: "GAP", field: "GN", title: "Register the business", dependsOn: [], estimate: 52, estimateSource: "https://ico.org.uk/for-organisations/data-protection-fee/" },
      { seq: 2, typeCode: "GAP", field: "GN", title: "Flyers", dependsOn: [], estimate: 1 },
    ];
    expect(LEARN_AFTER).toBe(3);
    const out = withLearned(rows, learned, "GBP");
    expect(out[1]).toEqual(rows[1]); // one finished
    expect(out[0]).toEqual(rows[0]); // the official fee stands
    const plain = { seq: 1, typeCode: "GAP", field: "GN", title: "Register the business", dependsOn: [], estimate: 1 };
    expect(withLearned([plain], learned, "GBP")[0]).toMatchObject({ estimate: 90.02, estimateSource: learnedSource(3) });
    expect(withLearned([plain], learned, "USD")[0]).toEqual(plain); // another currency learns apart
  });
});
