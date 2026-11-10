// The operator's watch list (Take-Rate §8): a price far below its field's settled work, a pair that settled work together and went quiet,
// and a company withdrawing jobs after others showed interest.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { watchList } from "../watch-queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

const code = () => `J-W${crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
async function co() { const p = await makePerson(); return makeCompany(p.id); }

describe("the watch list", () => {
  it("names a cheap open job, a quiet pair and repeat withdrawals after interest", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await co(); const b = await co(); const c = await co();
    const old = new Date(Date.now() - 90 * 86400_000);
    const job = (over: Record<string, unknown>) => ({ id: crypto.randomUUID(), code: code(), company_id: a.id, field_id: "PR", title: "Work", price: 100000n, currency: "ZAR", state: "open", ...over });
    // three settled at R1,000 make the field's lower quartile R1,000; a R200 open job is under 40% of it. a and b settled together, then stopped
    await db().insertInto("jobs").values([0, 1, 2].map(() => job({ state: "confirmed", holder_company_id: b.id, confirmed_at: old, posted_at: old }))).execute();
    const cheap = job({ price: 20000n, title: "Suspiciously cheap" });
    await db().insertInto("jobs").values(cheap).execute();
    const w1 = job({ company_id: c.id, state: "withdrawn" }); const w2 = job({ company_id: c.id, state: "withdrawn" });
    await db().insertInto("jobs").values([w1, w2]).execute();
    await db().insertInto("job_looks").values([{ job_id: w1.id, company_id: a.id }, { job_id: w2.id, company_id: b.id }]).execute();
    const w = await watchList();
    expect(w.cheap.map((j) => j.code)).toContain(cheap.code);
    expect(w.cheap.find((j) => j.code === cheap.code)?.p25).toBe(100000n);
    expect(w.quiet.some((p) => p.n >= 3)).toBe(true);
    expect(w.withdrew.map((x) => x.handle)).toContain(c.handle);
  });
});
