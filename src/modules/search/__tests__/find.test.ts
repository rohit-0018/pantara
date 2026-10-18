import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { search } from "../queries";
import { hitDetails } from "../find-queries";
import { filterPlaces, PLACE_GROUPS } from "../ui/places";
import { post as postJob } from "@/modules/jobs/acts/post";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("quick find", () => {
  it("lists only real places, and narrows them by every word typed", () => {
    const all = PLACE_GROUPS.flatMap((g) => g.places);
    expect(all.length).toBeGreaterThan(20);
    expect(all.every((p) => !p.path.includes(":") && !p.path.startsWith("/ops"))).toBe(true);
    expect(filterPlaces("payout").flatMap((g) => g.places.map((p) => p.path))).toContain("/money");
    expect(filterPlaces("zzqxv")).toEqual([]);
  });

  it("draws a job hit with its field, state and price", async () => {
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Finder" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const word = `qf${Date.now().toString(36)}`;
    shows(await postJob({ title: `Index ${word}`, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
    const r = await search(word, actor);
    const d = await hitDetails(r, actor);
    expect(d.jobs.get(r.jobs[0]!.id)).toMatchObject({ state: "open", price: "1000", field: { id: "PR", name: "Protocol Engineering" } });
  });
});
