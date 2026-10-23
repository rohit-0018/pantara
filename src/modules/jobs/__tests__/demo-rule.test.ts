import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { countsFor, demoShownLine } from "@/core/settled";
import { workFigures } from "../queries";
import { demoShown } from "../market-queries";
import { offHold } from "@/modules/money/money-queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const job = (over: Partial<Parameters<typeof countsFor>[0]> = {}) => ({ demo: false, posterDemo: false, holderDemo: false, companyId: "a", holderId: "b", ...over });

describe("the one rule for demonstration rows (core/settled countsFor)", () => {
  it("a real job counts for everybody; a demo job only on a demo company's own figures", () => {
    expect(countsFor(job(), null)).toBe(true);
    expect(countsFor(job(), { companyId: "a", demo: false })).toBe(true);
    expect(countsFor(job({ demo: true }), null)).toBe(false); // a stranger's figures are real only
    expect(countsFor(job({ demo: true }), { companyId: "a", demo: false })).toBe(false); // a real company counts no demo row, even its own
    expect(countsFor(job({ posterDemo: true }), { companyId: "a", demo: true })).toBe(true); // a demo account's own world
    expect(countsFor(job({ holderDemo: true }), { companyId: "b", demo: true })).toBe(true);
    expect(countsFor(job({ demo: true }), { companyId: "c", demo: true })).toBe(false); // another demo company's row is not its own
  });

  it("says how many are shown and not counted, and nothing when there are none", () => {
    expect(demoShownLine(0)).toBeNull();
    expect(demoShownLine(1)).toBe("1 demonstration row is shown here and not counted in the figures.");
    expect(demoShownLine(3)).toMatch(/^3 demonstration rows are/);
  });

  it("Home's strip, Money's direct work and the shown count read the same rule in SQL", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const pa = await makePerson(); const real = await makeCompany(pa.id);
    const pb = await makePerson(); const other = await makeCompany(pb.id);
    const pd = await makePerson(); const demoCo = await makeCompany(pd.id);
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demoCo.id).execute();
    const due = new Date(Date.now() + 5 * 86400_000);
    const put = (poster: string, holder: string, over: Record<string, unknown> = {}) => db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-DM${crypto.randomUUID().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster, holder_company_id: holder,
      title: "x", field_id: "PR", price: 100000, currency: "GBP", state: "accepted", posted_at: new Date(), accepted_at: new Date(), deadline: due, ...over }).execute();
    await put(other.id, real.id); // real work the real company holds
    await put(other.id, real.id, { demo: true }); // a demonstration row it holds: shown, not counted
    await put(other.id, demoCo.id, { state: "confirmed", confirmed_at: new Date(), delivered_at: new Date() }); // the demo company's own, both ticked

    const mine = await workFigures(real.id);
    expect(mine.held).toBe(1);
    expect(mine.uncounted).toBe(1); // its move (deliver) is drawn and said as not counted
    const theirs = await workFigures(demoCo.id);
    expect(theirs.total).toBe(1);
    expect(theirs.owed.GBP).toBe(100000n); // delivered, both ticked, not yet paid: its own

    const offReal = await offHold(real.id);
    expect(offReal.total).toBe(2);
    expect(offReal.running.n).toBe(1);
    expect(offReal.uncounted).toBe(1);
    const offDemo = await offHold(demoCo.id);
    expect(offDemo.owed).toEqual({ by: { GBP: 100000n }, n: 1 });

    // Home's shelf after the moves: what waits on the other side, counted rows only (the demo one stays out)
    await put(real.id, other.id, { title: "Theirs to deliver" }); await put(real.id, other.id, { title: "Demo, theirs", demo: true });
    const after = await workFigures(real.id);
    expect(after.moves.map((m) => m.move)).toEqual(["deliver", "deliver"]); // its own two holds, the demo one drawn and not counted
    expect(after.waiting.map((m) => [m.title, m.waitsOn])).toEqual([["Theirs to deliver", `Company ${other.handle} to deliver`]]);

    const shown = await demoShown(await actorFor(pa.id, real.id, "owner"));
    expect(shown.all).toBeGreaterThanOrEqual(2); // the demo row and the demo company's job, both visible, both public
  });
});
