// AI answers asked again every week (seo.setWeekly, seo.weekly; questions-2026-11-27 §15, design/31 G12): off until a member of a House
// company switches it on; each due week starts a run as theirs, through the same checks; a week that cannot run is skipped with a notice and
// nothing charged; a member who left ends it.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { setBrands, addPrompt, setWeekly, WEEK_MS } from "../acts/ai";
import { runWeekly } from "../jobs";
import { aiSetupOf } from "../ai-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));
const observer: DecisionEngine = { ...rulesEngine, name: "claude", async observe() { return { outcome: "answered", text: "1. Bean & Co", citations: [], retrieved: [], raw: null }; } };
async function house() { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
const runs = (co: string) => db().selectFrom("ai_vis_runs").select(["requested_by", "repeats"]).where("company_id", "=", co).execute();

describe("AI answers every week", () => {
  it("is House's, switched on and off by a member; a due week starts a run as theirs and the next is a week on", async () => {
    const p = await makePerson(); const free = await makeCompany(p.id);
    expect(await setWeekly({ on: true, repeats: 1 }, { actor: await actorFor(p.id, free.id, "owner") })).toMatchObject({ ok: false, code: "plan" });
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    setEngineForTests(observer);
    // @spec design/31 G12
    expect(await setWeekly({ on: true, repeats: 2 }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await aiSetupOf(s.co.id)).weekly).toMatchObject({ repeats: 2 });
    expect(await runWeekly(new Date())).toBe(0); // not due until a week on
    const due = new Date(Date.now() + WEEK_MS + 60_000);
    await runWeekly(due);
    expect(await runs(s.co.id)).toEqual([{ requested_by: s.p.id, repeats: 2 }]);
    const next = (await db().selectFrom("ai_vis_schedules").select("next_at").where("company_id", "=", s.co.id).executeTakeFirstOrThrow()).next_at;
    expect(+next).toBe(due.getTime() + WEEK_MS);
    await runWeekly(due); // run again at the same moment: nothing more is started
    expect(await runs(s.co.id)).toHaveLength(1);
    expect(await setWeekly({ on: false, repeats: 1 }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await aiSetupOf(s.co.id)).weekly).toBeNull();
  });

  it("a week that cannot run is skipped, told and not charged; a member who left ends it", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: [], aliases: [] }, competitors: [] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    setEngineForTests(observer);
    shows(await setWeekly({ on: true, repeats: 1 }, { actor: s.actor }));
    await db().updateTable("companies").set({ plan: "standard" }).where("id", "=", s.co.id).execute(); // no longer House
    await runWeekly(new Date(Date.now() + WEEK_MS + 60_000));
    expect(await runs(s.co.id)).toEqual([]);
    const told = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", s.p.id).where("kind", "=", "seo.weekly_skipped").execute();
    expect(told).toHaveLength(1);
    expect(told[0]!.body).toMatch(/House/);
    expect(await db().selectFrom("credit_ledger").select("id").where("company_id", "=", s.co.id).where("reason", "like", "%ai_visibility%").execute()).toEqual([]);
    // the member who switched it on leaves: it ends
    const other = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), company_id: s.co.id, person_id: other.id, role: "owner" }).execute(); // a company keeps an owner
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("company_id", "=", s.co.id).where("person_id", "=", s.p.id).execute();
    await runWeekly(new Date(Date.now() + 3 * WEEK_MS));
    expect(await db().selectFrom("ai_vis_schedules").select("company_id").where("company_id", "=", s.co.id).execute()).toEqual([]);
  });
});
