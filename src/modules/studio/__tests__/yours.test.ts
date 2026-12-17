// "You" jobs (Checklist 23, the bookkeeping example in item 22): what only the owner can do is theirs, comes with what to have ready and
// the official page, is never posted, and is marked done by the owner.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { ownerTask, aiMode } from "@/core/engine/cut";
import { postPlan, markYours, setBy, savePlan } from "../acts/plan";
import { lockedSeqs } from "../locks";
import { ownerToDos } from "../queries";
import { runPlan, brickState } from "@/modules/projects/ui/map-model";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

const row = (seq: number, title: string, o: Record<string, unknown> = {}) => ({ seq, title, fieldId: "GN", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "ground", dependsOn: [] as number[], postedJobId: null, ...o });

async function setUp(rows: ReturnType<typeof row>[]) {
  const p = await makePerson(); const c = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, c.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: c.id, person_id: p.id, objective: "Launch a bookkeeping service", state: "draft", rows: JSON.stringify(rows) }).execute();
  return { actor, id };
}
const rowsOf = async (id: string) => (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as { seq: number; by?: string; doneAt?: string | null; postedJobId?: string | null }[];

describe("work only the owner can do", () => {
  it("names the owner's own acts from the bookkeeping example, each with what to have ready and checked official links", () => {
    // @spec Checklist 22-23 · Register the business, open a bank account, AML supervision, the ICO fee, Xero partner, sign off the books (You)
    for (const t of ["Register the business", "Open a business bank account", "Get anti-money-laundering supervision with HMRC, AAT or ICB", "Pay the ICO data protection fee",
      "Set up as a Xero or QuickBooks partner", "Sign off the books", "Register for VAT", "Register as an employer for PAYE", "Sign the lease for the shop",
      "Calls to local accountants to ask for referrals", "Approve and submit the VAT return"]) {
      const task = ownerTask(t);
      expect(task, t).not.toBeNull();
      expect(aiMode("GN", t), t).toBeNull(); // never Pantara AI's
      for (const l of task!.links) expect(l.href, t).toMatch(/^https:\/\/(www\.gov\.uk|ico\.org\.uk|www\.xero\.com)\//);
    }
    expect(ownerTask("Pay the ICO data protection fee")!.links[0]!.href).toBe("https://ico.org.uk/for-organisations/data-protection-fee/");
  });
  it("leaves preparing, comparing, checking and mixed work with whoever does it", () => {
    for (const t of ["Draft the engagement letter, terms and privacy notice", "Compare business bank accounts", "Prepare Making Tax Digital updates every quarter",
      "Company set-up and ownership paperwork", "Food business registration and licences", "Negotiate the lease", "Accountant, bookkeeping and tax set up", "Site found and lease agreed"])
      expect([t, ownerTask(t)]).toEqual([t, null]);
  });
});

describe("a \"You\" job on the plan", () => {
  it("is never posted, takes no place in the plan's limit, shows as Yours until the owner marks it done", async () => {
    // @spec Checklist 23 · These bricks go on the owner's to-do list and are never posted to the Market
    const { actor, id } = await setUp([row(1, "Open a business bank account", { by: "you", price: null }), row(2, "Indemnity insurance from a broker")]);
    expect(await postPlan({ confirmed: true, planId: id, seqs: [1] }, { actor })).toMatchObject({ ok: false, code: "yours" });
    expect(await setBy({ planId: id, seq: 1, by: "market" }, { actor })).toMatchObject({ ok: false, code: "yours" });
    expect(await markYours({ planId: id, seq: 2, done: true }, { actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect([...lockedSeqs(await rowsOf(id), 1)]).toEqual([]); // the bank account takes no place: the one job left fits a limit of one
    const yours = { done: false, ready: ["x"], links: [] };
    const brick = { seq: 1, after: [], postedJobId: null, ai: undefined, capital: undefined, price: null, locked: false, jobState: null, yours };
    expect(brickState(brick)).toEqual({ kind: "waiting", word: "Yours" });
    expect(runPlan([brick]).yours).toHaveLength(1);
    expect(runPlan([brick]).unpriced).toHaveLength(0); // no price to ask for
    expect((await markYours({ planId: id, seq: 1, done: true }, { actor })).ok).toBe(true);
    expect((await rowsOf(id)).find((r) => r.seq === 1)!.doneAt).toEqual(expect.any(String));
    expect(brickState({ ...brick, yours: { ...yours, done: true } })).toEqual({ kind: "made", word: "Done" });
    expect(await markYours({ planId: id, seq: 1, done: true }, { actor })).toMatchObject({ ok: false, code: "empty" });
    const posted = await postPlan({ confirmed: true, planId: id }, { actor }); // the whole plan: the market row goes, the owner's stays
    expect(posted.ok, JSON.stringify(posted)).toBe(true);
    const after = await rowsOf(id);
    expect(after.find((r) => r.seq === 1)!.postedJobId ?? null).toBeNull();
    expect(after.find((r) => r.seq === 2)!.postedJobId).toEqual(expect.any(String));
  });
  it("a row written or renamed to the owner's act becomes theirs; renamed to other work it is the market's again", async () => {
    const { actor, id } = await setUp([row(1, "Business bank account research"), row(2, "Indemnity insurance from a broker")]);
    const saved = (await rowsOf(id)) as unknown as Record<string, unknown>[];
    const at = (await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at.toISOString();
    expect((await savePlan({ planId: id, at, rows: saved.map((r) => (r.seq === 1 ? { ...r, title: "Open a business bank account" } : r)) } as never, { actor })).ok).toBe(true);
    expect((await rowsOf(id)).find((r) => r.seq === 1)!.by).toBe("you");
    const at2 = (await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at.toISOString();
    const now = (await rowsOf(id)) as unknown as Record<string, unknown>[];
    expect((await savePlan({ planId: id, at: at2, rows: now.map((r) => (r.seq === 1 ? { ...r, title: "Bookkeeping software set-up" } : r)) } as never, { actor })).ok).toBe(true);
    expect((await rowsOf(id)).find((r) => r.seq === 1)!.by).toBeUndefined();
  });
});

describe("a \"You\" job is never priced (live check 2026-12-14)", () => {
  it("estimate and estimateGaps leave it without a price; the cut's own words for registering the company are the owner's", async () => {
    const { estimate, estimateGaps } = await import("../acts/plan");
    const rows = [{ ...row(1, "Open a business bank account", { by: "you" }), price: null }, { ...row(2, "Indemnity insurance from a broker"), price: 50000n }] as never;
    expect((await estimate(rows)).rows.find((r) => r.seq === 1)!.price).toBeNull();
    expect(estimateGaps(rows, 300000n).find((r) => r.seq === 1)!.price).toBeNull();
    expect(ownerTask("Company registered at Companies House")).not.toBeNull();
    expect(ownerTask("Register for AML supervision with HMRC")).not.toBeNull();
  });
});

describe("the owner's to-do list (Checklist 46)", () => {
  it("lists the open You jobs of plans in the company's projects, by project_id or the project conversation that cut them", async () => {
    // @spec Checklist 46 · the to-do list: what waits on the owner, read once for Home
    const { actor, id } = await setUp([row(1, "Open a business bank account", { by: "you", price: null }), row(2, "Register for VAT", { by: "you", price: null, doneAt: new Date().toISOString() }), row(3, "Logo")]);
    expect(await ownerToDos(actor.companyId!)).toEqual([]); // a plan in no project is the Studio's, not a project to-do
    const pid = uuidv7(), code = `P-Y${pid.slice(-5).toUpperCase()}`;
    await db().insertInto("projects").values({ id: pid, code, company_id: actor.companyId!, title: "Bookkeeping in Leeds", objective: "" }).execute();
    await db().insertInto("assistant_threads").values({ id: uuidv7(), company_id: actor.companyId!, person_id: actor.personId, title: "Books", project_id: pid, plan_ids: [id] }).execute();
    expect(await ownerToDos(actor.companyId!)).toEqual([{ planId: id, seq: 1, title: "Open a business bank account", projectCode: code, projectTitle: "Bookkeeping in Leeds" }]);
    await db().updateTable("studio_plans").set({ project_id: pid }).where("id", "=", id).execute();
    expect((await markYours({ planId: id, seq: 1, done: true }, { actor })).ok).toBe(true);
    expect(await ownerToDos(actor.companyId!)).toEqual([]); // marked done: off Home and off the project's Waiting on you
    const other = await setUp([row(1, "Sign the lease for the shop", { by: "you", price: null })]);
    expect(await ownerToDos(other.actor.companyId!)).toEqual([]); // another company's projects are not this one's
  });

  it("leaves out a project that is gone: its own jobs no longer wait on the owner (QA 15 Dec Q15-7)", async () => {
    // @spec Checklist 46 · Home and the project count the same, live, rows
    const { actor, id } = await setUp([row(1, "Open a business bank account", { by: "you", price: null })]);
    const pid = uuidv7(), code = `P-Z${pid.slice(-5).toUpperCase()}`;
    await db().insertInto("projects").values({ id: pid, code, company_id: actor.companyId!, title: "Bookkeeping in Leeds", objective: "" }).execute();
    await db().updateTable("studio_plans").set({ project_id: pid }).where("id", "=", id).execute();
    expect((await ownerToDos(actor.companyId!)).map((r) => r.title)).toEqual(["Open a business bank account"]);
    const { deleteProject } = await import("@/modules/projects/acts/delete");
    expect((await deleteProject({ projectId: pid } as never, { actor })).ok).toBe(true);
    expect(await ownerToDos(actor.companyId!)).toEqual([]);
  });
});
