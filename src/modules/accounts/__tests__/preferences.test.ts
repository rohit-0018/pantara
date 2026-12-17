// accounts.savePreferences (0054; Kirill 2026-10-21): one row a person, each step merged in without wiping the others. Since 0166 the
// sectors are fields of work (up to five), an owner says an industry and a monthly budget, an investor brackets and stages.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { savePreferences } from "../acts/preferences";
import { preferencesOf } from "../queries";
import { seedTaxonomy } from "../../../../db/seed/system/taxonomy";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

beforeAll(async () => { await seedTaxonomy(db()); });

describe("onboarding preferences", () => {
  // @spec client checklist · 80.3 "industry (owners) or fields (workers)"; 80.4 "monthly budget (owners)"
  it("merges each step's part into the one row", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await preferencesOf(p.id)).toBeNull();
    expect((await savePreferences({ intents: ["do", "fund", "do"], intent_note: "I build front ends for DeFi teams" }, { actor })).ok).toBe(true);
    expect((await savePreferences({ sectors: ["PR", "FE"] }, { actor })).ok).toBe(true);
    expect((await savePreferences({ industries: ["hospitality.cafes", "shops.food"], industry_other: "oat milk bar" }, { actor })).ok).toBe(true);
    expect((await savePreferences({ min_job_minor: 200000n, min_job_currency: "GBP", accept_kinds: ["equity", "tokens"], cheque_band: "50k-250k", fund_stages: ["Seed"], fund_industries: ["crypto", "finance.vc-pe"] }, { actor })).ok).toBe(true);
    expect((await savePreferences({ monthly_budget_minor: 150000n, monthly_budget_currency: "GBP" }, { actor })).ok).toBe(true);
    expect(await preferencesOf(p.id)).toMatchObject({
      intents: ["do", "fund"], intent_note: "I build front ends for DeFi teams", sectors: ["PR", "FE"],
      industries: ["hospitality.cafes", "shops.food"], industry_other: "oat milk bar", fund_industries: ["crypto", "finance.vc-pe"], fund_stages: ["Seed"],
      min_job_minor: 200000n, min_job_currency: "GBP", accept_kinds: ["equity", "tokens"], cheque_band: "50k-250k", monthly_budget_minor: 150000n,
    });
  });
  // @spec client checklist · 76 "each worker up to five"; 77 "retire Capital and Introductions"
  it("refuses a field, an industry or a choice that is not offered, a sixth field, a retired field, and someone not confirmed", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await savePreferences({ sectors: ["ZZ"] }, { actor })).toMatchObject({ ok: false });
    expect(await savePreferences({ sectors: ["PR", "FE", "DS", "RS", "GR", "LE"] }, { actor })).toMatchObject({ ok: false, says: expect.stringMatching(/up to 5/) });
    expect(await savePreferences({ sectors: ["CP"] }, { actor })).toMatchObject({ ok: false }); // Capital moved to the Capital tab
    expect(await savePreferences({ industries: ["hospitality.knitting"] }, { actor })).toMatchObject({ ok: false });
    expect(await savePreferences({ industries: ["hospitality"] }, { actor })).toMatchObject({ ok: false }); // an owner picks a sub-bracket, not a bracket
    expect(await savePreferences({ industries: ["hospitality.cafes", "shops.food", "shops.online", "media.design"] }, { actor })).toMatchObject({ ok: false });
    expect((await savePreferences({ intents: ["rich" as "do"] }, { actor })).ok).toBe(false);
    const u = await makePerson({ verified: false });
    expect((await savePreferences({ intents: ["do"] }, { actor: await actorFor(u.id) })).ok).toBe(false);
    expect(await preferencesOf(p.id)).toBeNull();
  });
});
