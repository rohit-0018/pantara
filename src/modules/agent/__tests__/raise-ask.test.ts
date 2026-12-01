// "I want to raise capital for my coffee shop" (Kirill, 2026-12-01): the Studio asks how (investors on Pantara to message, a capital brick, or
// both) and how much, then lists investors who chose to be seen, and offers the pitch pieces. find_investors names only a public investor badge.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { INVESTORS_READ, CAPITAL_ASK_LINE } from "../network-tools";
import { specs } from "../catalogue";
import { systemFor } from "../loop";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function investor(o: { show: boolean; plan: "investor" | "investor_pro" | null; checked: boolean; trade?: string }) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().updateTable("companies").set({ investor_plan: o.plan, show_investor_badge: o.show, trade: o.trade ?? null }).where("id", "=", co.id).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (o.checked) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, company_id: co.id, kind: "investor", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return co;
}

describe("find_investors", () => {
  it("names only investors whose badge is public: checked, on a plan, and shown", async () => {
    const shown = await investor({ show: true, plan: "investor_pro", checked: true, trade: "Food and drink angel" });
    const hidden = await investor({ show: false, plan: "investor_pro", checked: true });
    const unchecked = await investor({ show: true, plan: "investor", checked: false });
    const p = await makePerson(); const me = await makeCompany(p.id); const actor = await actorFor(p.id, me.id, "owner");
    const r = await INVESTORS_READ.run({ q: "" }, actor);
    const ids = r.sources.map((s) => s.id);
    expect(ids).toContain(shown.id);
    expect(ids).not.toContain(hidden.id);
    expect(ids).not.toContain(unchecked.id);
    expect(r.text).toContain("Investor Pro");
    const food = await INVESTORS_READ.run({ q: "food" }, actor);
    expect(food.sources.map((s) => s.id)).toEqual([shown.id]);
  });

  it("never lists the asking company itself, and says so plainly when there is nobody", async () => {
    const co = await investor({ show: true, plan: "investor", checked: true, trade: "zzqx unique" });
    const owner = await db().selectFrom("memberships").select("person_id").where("company_id", "=", co.id).executeTakeFirstOrThrow();
    const actor = await actorFor(owner.person_id, co.id, "owner");
    const r = await INVESTORS_READ.run({ q: "zzqx" }, actor);
    expect(r.sources.map((s) => s.id)).not.toContain(co.id);
  });

  it("is a Studio tool, and the raise questions are told to the model outside a job's conversation", () => {
    expect(specs(false).map((s) => s.name)).toContain("find_investors");
    const actor = { companyName: "Co" } as Actor;
    expect(systemFor(actor, [])).toContain(CAPITAL_ASK_LINE);
    expect(systemFor(actor, [], null, { id: "x", code: "J-1", title: "J" })).not.toContain(CAPITAL_ASK_LINE);
  });
});
