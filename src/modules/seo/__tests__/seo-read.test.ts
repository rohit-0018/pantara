// The Studio reads a site's SEO check from what Pantara stored, every time it is asked (client call 2026-11-24, 01:04:02: after a context
// reset the answers must be "accurate and consistent"): the same figures as /seo, the newest check per site, another company's never.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { callTool } from "@/modules/agent/catalogue";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const scan = (company_id: string, requested_by: string, site: string, score: number, at: string, failing: string[]) => ({
  id: uuidv7(), company_id, requested_by, site, state: "done", created_at: new Date(at), done_at: new Date(at),
  findings: JSON.stringify({ score, facts: {}, findings: [{ key: "ok", ok: true, says: "Has a title", fix: null, field: null }, ...failing.map((f, i) => ({ key: `f${i}`, ok: false, says: f, fix: `Fix ${f.toLowerCase()}`, field: "FE" })), { key: "n", ok: false, says: "Market not placed", fix: null, field: null, note: true }] }),
  proposed_jobs: JSON.stringify([{ seq: 1, title: "Fix the page head", criteria: ["Done"] }]),
});

describe("seo_checks", () => {
  it("reads the newest stored check per site, the same answer twice, and nothing of another company's", async () => {
    // @spec §SEO & GEO · the Studio answers from the stored check
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const ctx = { actor, threadId: uuidv7(), memberSaid: ["what is my SEO score?"] };
    const none = (await callTool("seo_checks", {}, ctx)) as { kind: string; result: { text: string; thin: boolean } };
    expect(none.result.thin).toBe(true);
    expect(none.result.text).toContain("/seo");
    const q = await makePerson(); const other = await makeCompany(q.id);
    await db().insertInto("visibility_scans").values([
      scan(co.id, p.id, "cafe.example", 54, "2026-12-01T10:00:00Z", ["No meta description", "No Open Graph tags"]),
      scan(co.id, p.id, "cafe.example", 40, "2026-11-20T10:00:00Z", ["Old failure"]),
      scan(other.id, q.id, "rival.example", 99, "2026-12-02T10:00:00Z", []),
    ] as never).execute();
    const one = (await callTool("seo_checks", {}, ctx)) as { kind: string; result: { text: string; sources: { href: string }[] } };
    expect(one.kind).toBe("read");
    expect(one.result.text).toContain("cafe.example, checked 2026-12-01 (UTC): score 54/100; 2 of 3 checks fail.");
    expect(one.result.text).toContain("Fails: No meta description Fix: Fix no meta description");
    expect(one.result.text).toContain("Jobs proposed: Fix the page head.");
    expect(one.result.text).not.toContain("Old failure");
    expect(one.result.text).not.toContain("rival.example");
    expect(one.result.sources[0]!.href).toBe("/seo");
    const again = (await callTool("seo_checks", {}, { ...ctx, threadId: uuidv7() })) as typeof one; // a new conversation, as after a reset
    expect(again.result.text).toBe(one.result.text);
    // a long history after the check (failed and running scans) never hides it, and a scan with no site is left out (review of #66)
    await db().insertInto("visibility_scans").values(Array.from({ length: 12 }, (_, i) => ({ id: uuidv7(), company_id: co.id, requested_by: p.id, site: i % 2 ? "cafe.example" : null, state: "failed", created_at: new Date(`2026-12-05T10:${String(i).padStart(2, "0")}:00Z`) })) as never).execute();
    await db().insertInto("visibility_scans").values(scan(co.id, p.id, "shop.example", 70, "2026-11-01T10:00:00Z", Array.from({ length: 10 }, (_, i) => `Failure ${i}`)) as never).execute();
    const late = (await callTool("seo_checks", {}, ctx)) as typeof one;
    expect(late.result.text).toContain("cafe.example, checked 2026-12-01");
    expect(late.result.text).toContain("shop.example, checked 2026-11-01 (UTC): score 70/100; 10 of 11 checks fail.");
    expect(late.result.text).toContain("…and 2 more failing checks at /seo.");
    expect(late.result.text).not.toContain("the site,");
  });
});
