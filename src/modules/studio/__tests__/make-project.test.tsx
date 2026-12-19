// @spec Checklist 31 — "Make it a project": one click creates the project with its plans, suggested budget pots, suggested switches and
// the business memory. Nothing is posted or spent until the owner confirms.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("@/app/_actions/projects", () => ({ setPotAction: async () => null, removePotAction: async () => null, undoPotChangeAction: async () => null, setManagerLimitAction: async () => null, keepPotAction: async () => null, dismissSwitchIdeaAction: async () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
import "@/modules/studio/events";
import "@/modules/projects/events";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fromPlan } from "@/modules/projects/acts/project";
import { keepPot, dismissSwitchIdea, setPot } from "@/modules/projects/acts/pots";
import { potsOf } from "@/modules/projects/pot-queries";
import { switchIdeasOf } from "@/modules/projects/switch-ideas";
import { Pots, potsLine } from "@/modules/projects/ui/Pots";
import { SwitchIdeas } from "@/modules/projects/ui/SwitchIdeas";
import { BusinessMemory } from "@/modules/projects/ui/BusinessMemory";
import { switchIdeas, suggestedPot } from "../make-project";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const row = (seq: number, title: string, price: string | null, extra: Record<string, unknown> = {}) => ({ seq, title, fieldId: "DS", typeCode: null, price, currency: "GBP", criteria: ["Done"], scope: "x", phase: "build", dependsOn: [], postedJobId: null, ...extra });
const ROWS = [row(1, "Shop fit-out and counter", "1500000"), row(2, "Shop website with menu", "30000", { fieldId: "FE" }), row(3, "Brand and logo", "40000", { by: "ai", ai: { kind: "logo", what: "a logo", aiHours: 1, marketWeeks: 1 } }), row(4, "Register the food business", null, { by: "you" })];
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&rsquo;|&#x27;/g, "'").replace(/\s+/g, " ");

async function setUp(memoryOn = true) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
  if (!memoryOn) await db().updateTable("persons").set({ studio_memory: false }).where("id", "=", p.id).execute();
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a small coffee shop in Manchester city centre.", state: "draft", budget_minor: "4000000", budget_currency: "GBP",
    economics: JSON.stringify({ currency: "GBP", item: "cup of coffee", figures: {} }), rows: JSON.stringify(ROWS) }).execute();
  return { p, co, actor, planId: id };
}

describe("what a plan suggests (Checklist 31)", () => {
  it("a website in the plan suggests the weekly check and a Rule on it; a business that sells suggests the weekly AI answers", () => {
    const rows = ROWS.map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null })) as Parameters<typeof switchIdeas>[0];
    expect(switchIdeas(rows, true).map((i) => i.kind)).toEqual(["site_watch", "site_rule", "ai_answers"]);
    expect(switchIdeas(rows, true)[0]!.why).toMatch(/job 2, Shop website with menu/);
    expect(switchIdeas(rows.filter((r) => r.seq !== 2), false)).toEqual([]);
    expect(switchIdeas(rows.filter((r) => r.seq !== 2), true).map((i) => i.kind)).toEqual(["ai_answers"]);
    // @spec QA 17 Dec · the site's job is the site itself, not one about its words
    const words = [{ seq: 8, title: "Menu and website wording", fieldId: "GR", currency: "GBP", price: null }, { seq: 11, title: "Website with online bookings", fieldId: "FE", currency: "GBP", price: null }] as Parameters<typeof switchIdeas>[0];
    expect(switchIdeas(words, false)[0]!.why).toMatch(/job 11, Website with online bookings/);
  });
  it("suggests one pot: the plan's money jobs with Pantara's fee, once; none when nothing is paid in money", () => {
    const rows = ROWS.map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null })) as Parameters<typeof suggestedPot>[0];
    const pot = suggestedPot(rows, "Open a small coffee shop in Manchester city centre.")!;
    expect(pot).toMatchObject({ currency: "GBP", name: "Open a small coffee shop in Manchester city centre" });
    expect(pot.sizeMinor).toBeGreaterThan(1530000n); // £15,300 of work with the fee on top; the AI logo and the owner's own job are not money
    expect(suggestedPot(rows.filter((r) => r.seq === 3 || r.seq === 4), "x")).toBeNull();
  });
});

describe("Make it a project (Checklist 31)", () => {
  it("one click makes the project with its plan, a suggested pot, suggested switches and the business memory, and posts nothing", async () => {
    const { co, actor, planId } = await setUp();
    const out = await fromPlan({ planId }, { actor });
    expect(out).toMatchObject({ ok: true });
    const project = await db().selectFrom("projects").select(["id", "code"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    expect((await db().selectFrom("studio_plans").select("project_id").where("id", "=", planId).executeTakeFirstOrThrow()).project_id).toBe(project.id);
    // nothing posted, held or spent
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", co.id).execute()).toEqual([]);
    // the pot is there, suggested, and counts for nothing
    const read = (await potsOf(project.id, actor))!;
    expect(read.pots).toHaveLength(1);
    expect(read.pots[0]).toMatchObject({ suggested: true, planId, period: "once", currency: "GBP" });
    expect(read.total).toEqual({});
    expect(potsLine(read)).toBe("1 suggested from the plan · keep it to count");
    // the switches, each off
    expect((await switchIdeasOf(project.id, actor)).map((i) => i.kind)).toEqual(["site_watch", "site_rule", "ai_answers"]);
    // the business memory: where, from the plan's words, and the money from its budget
    const mem = await db().selectFrom("business_memory").select(["kind", "value", "said"]).where("company_id", "=", co.id).orderBy("kind").execute();
    expect(mem.find((m) => m.kind === "money")).toMatchObject({ value: "£40,000", said: "The plan's budget: £40,000." });
    expect(mem.find((m) => m.kind === "place")?.value).toMatch(/Manchester/);
    // a second click opens the same project and adds nothing twice
    expect(await fromPlan({ planId }, { actor })).toMatchObject({ ok: true });
    expect(await db().selectFrom("project_pots").select("id").where("project_id", "=", project.id).execute()).toHaveLength(1);
  });

  it("the owner keeps the pot, and then it counts; or puts a switch aside", async () => {
    const { actor, planId, co } = await setUp();
    await fromPlan({ planId }, { actor });
    const project = await db().selectFrom("projects").select(["id"]).where("company_id", "=", co.id).executeTakeFirstOrThrow();
    const pot = (await potsOf(project.id, actor))!.pots[0]!;
    const html = text(renderToStaticMarkup(<Pots projectId={project.id} read={(await potsOf(project.id, actor))!} canSet isOwner gate={() => ({ ok: true })} />));
    expect(html).toContain("Suggested");
    expect(html).toContain("It counts for nothing until you keep it");
    expect(html).toContain("until you keep it, or save it under Change"); // Save pot keeps it too (QA 18 Dec E11-w)
    expect(html).toContain("Keep this pot");
    expect(await keepPot({ potId: pot.id }, { actor })).toMatchObject({ ok: true, says: expect.stringContaining("is kept") });
    const kept = (await potsOf(project.id, actor))!;
    expect(kept.pots[0]!.suggested).toBe(false);
    expect(kept.total.GBP!.size).toBe(pot.figures.size);
    expect(kept.changes[0]!.says).toMatch(/^Kept the suggested pot/);
    // saving a suggested pot's change keeps it too
    const other = await setUp();
    await fromPlan({ planId: other.planId }, { actor: other.actor });
    const op = await db().selectFrom("project_pots").selectAll().where("company_id", "=", other.co.id).executeTakeFirstOrThrow();
    await setPot({ projectId: op.project_id, potId: op.id, planId: op.plan_id, name: op.name, sizeMinor: BigInt(op.size_minor), currency: "GBP", period: "once", carryOver: false, askAboveMinor: 0n }, { actor: other.actor });
    expect((await db().selectFrom("project_pots").select("suggested").where("id", "=", op.id).executeTakeFirstOrThrow()).suggested).toBe(false);
    // a switch put aside is gone from the suggestions
    expect(await dismissSwitchIdea({ projectId: project.id, kind: "site_rule" }, { actor })).toMatchObject({ ok: true });
    expect((await switchIdeasOf(project.id, actor)).map((i) => i.kind)).toEqual(["site_watch", "ai_answers"]);
    // another company can neither keep the pot nor read the suggestions
    const stranger = await setUp();
    expect(await keepPot({ potId: pot.id }, { actor: stranger.actor })).toMatchObject({ ok: false });
    expect(await switchIdeasOf(project.id, stranger.actor)).toEqual([]);
  });

  it("keeps no business memory when the person's memory is off, and never replaces what the founder said", async () => {
    const off = await setUp(false);
    await fromPlan({ planId: off.planId }, { actor: off.actor });
    expect(await db().selectFrom("business_memory").select("kind").where("company_id", "=", off.co.id).execute()).toEqual([]);
    const on = await setUp();
    await db().insertInto("business_memory").values({ company_id: on.co.id, kind: "money", value: "£25k", said: "I have £25k saved.", person_id: on.p.id }).execute();
    await fromPlan({ planId: on.planId }, { actor: on.actor });
    expect((await db().selectFrom("business_memory").select("value").where("company_id", "=", on.co.id).where("kind", "=", "money").executeTakeFirstOrThrow()).value).toBe("£25k");
  });

  it("draws each suggested switch off, with why and where to switch it on, and the memory with where each fact came from", () => {
    const ideas = [{ kind: "site_watch" as const, why: "The plan makes a website (job 2)." }, { kind: "ai_answers" as const, why: "People ask AI assistants." }];
    const t = text(renderToStaticMarkup(<SwitchIdeas projectId="p" ideas={ideas} on={{ ai_answers: true }} canSet gate={() => ({ ok: true })} />));
    expect(t).toContain("Check the website every week Off · suggested The plan makes a website (job 2). Switch it on in Monitoring Not now");
    expect(t).toContain("Ask AI assistants every week whether they name the business On");
    const m = text(renderToStaticMarkup(<BusinessMemory lines={[{ label: "Money they have", value: "£40,000", said: "The plan's budget: £40,000.", threadId: null }]} />));
    expect(m).toContain("Money they have £40,000 From: “The plan's budget: £40,000.”");
  });
});
