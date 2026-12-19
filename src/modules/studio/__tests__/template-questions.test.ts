// Templates used through their own questions (design/32): every template's questions are whole (each answer names rows that exist, adds
// rows that do not collide, never empties the plan), and picking one opens a project fitted to the answers by rule, its answers kept and
// its conversation opened on what they changed.
import { describe, it, expect, vi, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { tailor, answersFor, questionsOf } from "@/core/engine/tailor";
import type { CutRow, Registry } from "@/core/ports/engine";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
import { STARTER_QUESTIONS } from "../../../../db/seed/system/cut-starter-questions";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { CUT_QUESTIONS } from "../../../../db/seed/system/cut-questions";
import { BASE_TEMPLATES } from "../../../../db/seed/system/cuts-base";
import { CUT_HAVE } from "../../../../db/seed/system/cut-have";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const who: { actor: unknown } = { actor: null };
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => who.actor }));

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
const fields = new Set<string>(FIELDS.map((f) => f.id));

describe("every template's questions", () => {
  it("each starter asks 4 to 6, what the member has first and several at once, every answer naming its own rows", () => {
    expect(Object.keys(STARTER_QUESTIONS).sort()).toEqual(STARTER_TEMPLATES.map((t) => t.label).sort());
    for (const t of STARTER_TEMPLATES) {
      const qs = questionsOf(t.questions);
      expect(qs.length, t.label).toBe(t.questions.length); // none lost to the check the server applies
      expect(qs.length, t.label).toBeGreaterThanOrEqual(4);
      expect(qs.length, t.label).toBeLessThanOrEqual(6);
      expect(qs[0], t.label).toMatchObject({ id: "have", multi: true });
      expect(qs[0]!.options[0], t.label).toMatchObject({ value: "none", label: "Nothing yet, start from zero" });
      const seqs = new Set(t.rows.map((r) => r.seq));
      const added = new Set<number>();
      for (const q of qs) {
        expect(q.why?.length, `${t.label}/${q.id}: says why`).toBeGreaterThan(5);
        if (!q.multi) expect(q.options[0]!.drop ?? [], `${t.label}/${q.id}: first is as written`).toEqual([]);
        for (const o of q.options.slice(1)) {
          expect((o.drop?.length ?? 0) + (o.add?.length ?? 0), `${t.label}/${q.id}/${o.value}: changes the plan`).toBeGreaterThan(0);
          for (const d of o.drop ?? []) expect(seqs.has(d), `${t.label}/${q.id}/${o.value}: drops row ${d}`).toBe(true);
          for (const a of o.add ?? []) {
            expect(a.seq, `${t.label}: an added row is numbered past the template's`).toBeGreaterThan(100);
            expect(added.has(a.seq), `${t.label}: added row ${a.seq} once`).toBe(false); added.add(a.seq);
            expect(fields.has(a.field), `${t.label}: added row's field ${a.field}`).toBe(true);
            for (const d of a.dependsOn) expect(seqs.has(d), `${t.label}: added row waits on ${d}`).toBe(true);
          }
          // no single answer guts the plan
          const one = tailor(t.rows, qs, { [q.id]: q.multi ? [o.value] : o.value }, registry);
          expect(one.length, `${t.label}/${q.id}/${o.value}`).toBeGreaterThanOrEqual(Math.ceil(t.rows.length / 2));
        }
      }
      // everything already there and every other answer at its last choice still leaves work to plan
      const most = Object.fromEntries(qs.map((q) => [q.id, q.multi ? q.options.slice(1).map((o) => o.value) : q.options.at(-1)!.value]));
      expect(tailor(t.rows, qs, most, registry).length, `${t.label}: answered every way`).toBeGreaterThan(3);
    }
  });

  it("the platform's other templates keep theirs, what the member has asked first, every answer naming rows that exist", () => {
    const rest = [...CUT_TEMPLATES.map((t) => ({ ...t, questions: CUT_QUESTIONS[t.label] ?? [] })), ...BASE_TEMPLATES];
    for (const t of rest) {
      const qs = questionsOf(t.questions);
      expect(qs.length, t.label).toBeGreaterThan(0);
      const seqs = new Set(t.rows.map((r: CutRow) => r.seq));
      for (const q of qs) for (const o of q.options) for (const d of o.drop ?? []) expect(seqs.has(d), `${t.label}/${q.id}`).toBe(true);
      // what the member has, first and several at once, as the starters ask it; asked once, never again as a yes or no of its own
      expect(qs[0], t.label).toMatchObject({ id: "have", multi: true });
      expect(qs[0]!.options[0], t.label).toMatchObject({ value: "none", label: "Nothing yet, start from zero" });
      expect(qs[0]!.options.length, t.label).toBeGreaterThanOrEqual(3);
      expect(qs.filter((q) => q.id === "have"), t.label).toHaveLength(1);
      for (const f of CUT_HAVE[t.label]!.folds) expect(qs.some((q) => q.id === f), `${t.label}: ${f} folded into have`).toBe(false);
      for (const o of qs[0]!.options.slice(1)) expect(o.drop?.length, `${t.label}/have/${o.value}`).toBeGreaterThan(0);
      const all = qs[0]!.options.slice(1).map((o) => o.value);
      expect(tailor(t.rows, qs, { have: all }, registry).length, `${t.label}: has everything it asks about`).toBeGreaterThan(0);
    }
    expect(Object.keys(CUT_HAVE).sort()).toEqual(rest.map((t) => t.label).sort()); // every one of them, none that is not there
  });

  it("an answer the template does not offer is its first choice; a multi answer keeps only what it offers", () => {
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const qs = questionsOf(t.questions);
    const a = answersFor(qs, { have: ["company", "made-up"], [qs[1]!.id]: "nonsense" });
    expect(a.have).toEqual(["company"]);
    expect(a[qs[1]!.id]).toBe(qs[1]!.options[0]!.value);
    expect(answersFor(qs, {}).have).toEqual(["none"]);
  });
});

const REVIEW = "Check and sign the legal documents";
// @spec Checklist 20.1 · the bakery's site, which Pantara AI builds, has a contact form: a person checks the forms
const FORMS = "Check the website's forms";
describe("using a template", () => {
  beforeAll(async () => {
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    await db().insertInto("cut_templates").values({ label: t.label, title: t.title, field_id: t.field, matches: t.matches, rows: JSON.stringify(t.rows), confidence: t.confidence, questions: JSON.stringify(t.questions) }).onConflict((oc) => oc.doNothing()).execute();
  });

  it("opens a project fitted to the answers by rule, keeps them, and opens its conversation on what they changed", async () => {
    const { startTemplateAction } = await import("@/app/_actions/agent");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner"); who.actor = actor;
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const qs = questionsOf(t.questions);
    const have = qs[0]!.options.filter((o) => o.value !== "none").slice(0, 2);
    const gone = new Set(have.flatMap((o) => o.drop ?? []));
    // @spec design/32 §Using a template
    const o = await startTemplateAction({ title: t.title, label: t.label, as: co.id, answers: { have: have.map((x) => x.value) }, place: "Leeds", budget: 60000 });
    expect(o, JSON.stringify(o)).toMatchObject({ ok: true, href: expect.stringMatching(/^\/projects\/P-/) });
    const plan = await db().selectFrom("studio_plans").select(["rows", "template_label", "template_answers", "answers", "objective", "budget_minor", "project_id"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    const titles = (plan.rows as { title: string }[]).map((r) => r.title);
    expect(plan.template_label).toBe("starter-bakery");
    expect(plan.template_answers).toMatchObject({ answers: { have: have.map((x) => x.value) }, saw: { title: t.title } });
    expect(plan.answers).toEqual({ have: have.map((x) => x.value) }); // the plan page asks them again, ticked as given
    expect(plan.objective).toBe(`${t.title}.\nBased in Leeds.`); // named by its title alone
    expect(String(plan.budget_minor)).toBe("6000000");
    // @spec QA 2026-12-11 · this template's policy goes to the Market, so no review of a Pantara AI draft is added
    expect(titles.length).toBe(t.rows.length - gone.size + 1);
    expect(titles).not.toContain(REVIEW);
    expect(titles).toContain(FORMS);
    for (const seq of gone) expect(titles).not.toContain(t.rows.find((r) => r.seq === seq)!.title);
    const turn = await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as h", "h.id", "u.thread_id").select(["u.body", "u.role"]).where("h.project_id", "=", plan.project_id!).execute();
    expect(turn).toHaveLength(1);
    expect(turn[0]!.role).toBe("assistant");
    expect(turn[0]!.body).toContain(`**Your plan from the template "${t.title}"**\nBased in Leeds.`);
    expect(turn[0]!.body).toContain(`- What do you already have? **${have.map((x) => x.label).join(", ")}**`);
    for (const seq of gone) expect(turn[0]!.body).toContain(`- Left out: ${t.rows.find((r) => r.seq === seq)!.title}`);
    expect(turn[0]!.body).toMatch(new RegExp(`\\*\\*The plan: ${titles.length} jobs\\*\\*`));
  });

  // @spec QA 16 Dec 1 · a budget said in rupees is kept in rupees, at its scale
  it("keeps the budget in the currency the founder said it in", async () => {
    const { startTemplateAction } = await import("@/app/_actions/agent");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    expect(await startTemplateAction({ title: t.title, label: t.label, as: co.id, answers: {}, budget: 800000, budgetCurrency: "INR" })).toMatchObject({ ok: true });
    const plan = await db().selectFrom("studio_plans").select(["budget_minor", "budget_currency"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    expect({ minor: String(plan.budget_minor), currency: plan.budget_currency }).toEqual({ minor: "80000000", currency: "INR" });
  });
  // @spec QA 16 Dec S-3 · a card opened in a conversation keeps the owner's acts the member typed there; the template rows carry none (A)
  it("a template built from a conversation's card adds the owner's acts the member typed there", async () => {
    const { startTemplateAction } = await import("@/app/_actions/agent");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner"); who.actor = actor;
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const threadId = uuidv7();
    await db().insertInto("assistant_threads").values({ id: threadId, company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio" }).execute();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "member", body: "Start a bakery in Leeds. I need to open a business bank account and register the company for tax.", parts: "[]", sources: "[]", credits: 0 }).execute();
    const titlesOf = async () => ((await db().selectFrom("studio_plans").select("rows").where("company_id", "=", co.id).orderBy("created_at", "desc").executeTakeFirstOrThrow()).rows as { title: string }[]).map((r) => r.title);
    expect(await startTemplateAction({ title: t.title, label: t.label, as: co.id, answers: {}, threadId })).toMatchObject({ ok: true });
    expect(await titlesOf()).toEqual(expect.arrayContaining(["Open a business bank account", "Register for Corporation Tax"]));
  });
  it("on a plan that holds fewer jobs, every job is kept and the summary names the locked ones and what opens them (client checklist 2026-12-14)", async () => {
    const { startTemplateAction } = await import("@/app/_actions/agent");
    const p = await makePerson(); const co = await makeCompany(p.id); who.actor = await actorFor(p.id, co.id, "owner");
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const o = await startTemplateAction({ title: t.title, label: t.label, as: co.id, answers: {} });
    expect(o, JSON.stringify(o)).toMatchObject({ ok: true });
    const plan = await db().selectFrom("studio_plans").select(["rows", "project_id"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    const kept = (plan.rows as unknown[]).length;
    expect(kept).toBeGreaterThan(9); // every job is kept, past Free's 9 a project
    const turn = await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as h", "h.id", "u.thread_id").select("u.body").where("h.project_id", "=", plan.project_id!).executeTakeFirstOrThrow();
    expect(turn.body).toContain(`**Locked (${kept - 9})**\nFree holds 9 jobs a project, so ${kept - 9} jobs are locked; Operator on Plans opens them.`);
    expect(turn.body).not.toContain("Listed for later");
  });

  it("the project list counts the plan's work: its bricks to post, Pantara AI's pieces and what they come to (design/35 cycle 2)", async () => {
    const { startTemplateAction } = await import("@/app/_actions/agent");
    const { planCountsOf } = await import("@/modules/projects/project-queries");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    expect(await startTemplateAction({ title: t.title, label: t.label, as: co.id, answers: {} })).toMatchObject({ ok: true });
    const plan = await db().selectFrom("studio_plans").select(["project_id", "rows"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    const rows = plan.rows as { by?: string; ai?: unknown; fieldId: string; price?: string | null }[];
    const f = (await planCountsOf([plan.project_id!], co.id)).get(plan.project_id!)!;
    expect(f.ai.total).toBe(rows.filter((r) => r.ai && r.by === "ai").length);
    expect(f.toPost + f.ai.total).toBe(rows.filter((r) => r.fieldId !== "CP").length);
    expect(f.ai.made).toBe(0);
    expect(f.planned.GBP).toBe(rows.filter((r) => !(r.ai && r.by === "ai") && r.fieldId !== "CP").reduce((n, r) => n + (r.price ? BigInt(r.price) : 0n), 0n));
    expect((await planCountsOf([plan.project_id!], (await makeCompany(p.id)).id)).size).toBe(0); // another company's plans are never counted
  });

  it("taken as written, every row is there and the summary says nothing changed", async () => {
    const { startTemplateAction } = await import("@/app/_actions/agent");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const o = await startTemplateAction({ title: t.title, label: t.label, as: co.id, answers: {} });
    expect(o).toMatchObject({ ok: true });
    const plan = await db().selectFrom("studio_plans").select(["rows", "project_id"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    expect((plan.rows as { title: string }[]).map((r) => r.title)).toHaveLength(t.rows.length + 1);
    expect((plan.rows as { title: string }[]).map((r) => r.title)).toContain(FORMS);
    expect((plan.rows as { title: string }[]).map((r) => r.title)).not.toContain(REVIEW);
    const turn = await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as h", "h.id", "u.thread_id").select("u.body").where("h.project_id", "=", plan.project_id!).executeTakeFirstOrThrow();
    expect(turn.body).toContain("**What that changed**\nNothing: the template as written fits.");
  });
});
