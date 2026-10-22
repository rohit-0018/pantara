// accounts.savePreferences (0054; Kirill 2026-10-21): one row a person, each step merged in without wiping the others.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { savePreferences } from "../acts/preferences";
import { preferencesOf } from "../queries";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

describe("onboarding preferences", () => {
  it("merges each step's part into the one row", async () => {
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await preferencesOf(p.id)).toBeNull();
    expect((await savePreferences({ intents: ["do", "fund", "do"], intent_note: "I build front ends for DeFi teams" }, { actor })).ok).toBe(true);
    expect((await savePreferences({ sectors: ["PR"], subsectors: ["PR:Bridges"] }, { actor })).ok).toBe(true);
    expect((await savePreferences({ min_job_minor: 200000n, min_job_currency: "GBP", accept_kinds: ["equity", "tokens"], cheque_band: "50k-250k" }, { actor })).ok).toBe(true);
    expect(await preferencesOf(p.id)).toMatchObject({
      intents: ["do", "fund"], intent_note: "I build front ends for DeFi teams", sectors: ["PR"], subsectors: ["PR:Bridges"],
      min_job_minor: 200000n, min_job_currency: "GBP", accept_kinds: ["equity", "tokens"], cheque_band: "50k-250k",
    });
  });
  it("refuses a sector or a choice that is not offered, and someone not confirmed", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await savePreferences({ sectors: ["ZZ"] }, { actor })).toMatchObject({ ok: false });
    expect((await savePreferences({ subsectors: ["PR:Knitting"] }, { actor })).ok).toBe(false);
    expect((await savePreferences({ intents: ["rich" as "do"] }, { actor })).ok).toBe(false);
    const u = await makePerson({ verified: false });
    expect((await savePreferences({ intents: ["do"] }, { actor: await actorFor(u.id) })).ok).toBe(false);
    expect(await preferencesOf(p.id)).toBeNull();
  });
});
