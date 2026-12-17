// A company's own trades (client call 2026-10-19, item 34): what it sent off is kept as a template, offered to it alone next time.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { decompose, savePlan, postPlan } from "../acts/plan";
import { saveAsTemplate, deleteTemplate, matchWords } from "../acts/templates";
import { planById, ownTrades, startingTrades } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

async function fields() {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
}
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
const OBJ = "Raising money, and the paperwork under it";
const TITLE = "Keeper network bootstrap for the oracle relayers";

describe("a company's own trades", () => {
  it("what is posted is kept, without prices, and cuts the company's next sentence; another company never gets it", async () => {
    setEngineForTests(rulesEngine);
    await fields();
    const a = await company(); const b = await company();
    // the raise trade posts capital rows: only an accepted raiser posts those (client call 2026-11-07)
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: a.co.id, kind: "raiser", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const planId = (shows(await decompose({ objective: OBJ, template: "raise" }, { actor: a.actor })) as { planId: string }).planId;
    const plan = (await planById(planId, a.co.id))!;
    await savePlan({ planId, rows: plan.rows.map((r) => ({ ...r, price: "2500", ...(r.fieldId === "CP" ? { raise: "5000000" } : {}) })) }, { actor: a.actor }); // a raise is listed at the amount it seeks
    const posted = await postPlan({ confirmed: true, planId, title: TITLE, keep: true }, { actor: a.actor });
    expect(posted).toMatchObject({ ok: true });
    expect(posted.ok && posted.says).toContain("Kept as your trade for next time.");
    const kept = await db().selectFrom("cut_templates").selectAll().where("company_id", "=", a.co.id).executeTakeFirstOrThrow();
    expect(kept.title).toBe(TITLE);
    expect(JSON.stringify(kept.rows)).not.toContain("2500"); // no price is kept
    expect(kept.matches).toEqual(expect.arrayContaining(["keeper", "oracle", "relayers"]));
    expect(await ownTrades(a.co.id)).toEqual([{ label: kept.label, title: TITLE, rows: plan.rows.length }]);
    // the desk offers it first to its company, and not at all to another
    expect((await startingTrades(a.co.id))[0]).toMatchObject({ label: kept.label, own: true });
    expect((await startingTrades(b.co.id)).some((t) => t.label === kept.label)).toBe(false);

    // the company's next sentence in those words is cut from its own trade
    const again = await decompose({ objective: "bootstrap a keeper network for our oracle relayers" }, { actor: a.actor });
    expect(again.ok && again.says).toContain(`"${TITLE}", written up by @`);
    // another company, the same sentence: not offered, by words or by name
    const other = await decompose({ objective: "bootstrap a keeper network for our oracle relayers" }, { actor: b.actor });
    expect(other.ok && other.says).not.toContain(TITLE);
    const named = await decompose({ objective: TITLE, template: kept.label }, { actor: b.actor });
    expect(named.ok && named.says).not.toContain("picked by name");
    expect(await deleteTemplate({ label: kept.label }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("is kept without posting, named again it is rewritten not doubled, and removed by its company", async () => {
    setEngineForTests(rulesEngine);
    await fields();
    const a = await company();
    const planId = (shows(await decompose({ objective: OBJ, template: "raise" }, { actor: a.actor })) as { planId: string }).planId;
    expect(await saveAsTemplate({ planId, title: TITLE }, { actor: a.actor })).toMatchObject({ ok: true });
    expect(await saveAsTemplate({ planId, title: TITLE }, { actor: a.actor })).toMatchObject({ ok: true });
    const mine = await ownTrades(a.co.id);
    expect(mine).toHaveLength(1);
    expect((await planById(planId, a.co.id))!.state).toBe("draft"); // keeping is not posting
    expect(await deleteTemplate({ label: "raise" }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-found" }); // the platform's are not anyone's
    expect(await deleteTemplate({ label: mine[0]!.label }, { actor: a.actor })).toMatchObject({ ok: true });
    expect(await ownTrades(a.co.id)).toEqual([]);
  });

  it("matches on the objective's own words, without the plain ones", () => {
    expect(matchWords("We need the audit of our vault before mainnet, with a fuzz suite")).toEqual(["audit", "vault", "mainnet", "fuzz", "suite"]);
  });
});
