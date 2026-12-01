import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post, edit } from "../acts/post";
import { market } from "../queries";
import { bodyFrom } from "../form";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", fieldId: "PR", price: "90000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Dashboard live" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function poster() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  return { actor: await actorFor(p.id, co.id, "owner") };
}
const codeOf = (o: { ok: boolean; shows?: unknown; says?: string }) => { if (!o.ok) throw new Error(o.says); return (o.shows as { jobId: string; code: string }); };

describe("a job's card picture", () => {
  it("is written as posted, read on the market, changed by an edit, and none is the default look", async () => {
    // @spec §Posting · 1 (the card the job becomes; hamilton/uiexperiment)
    const { actor } = await poster();
    const a = codeOf(await post(body({ cardBg: 3 }), { actor }));
    const b = codeOf(await post(body({ title: "Audit the staking module" }), { actor }));
    const rows = (await market({}, null)).rows;
    expect(rows.find((r) => r.code === a.code)?.card_bg).toBe(3);
    expect(rows.find((r) => r.code === b.code)?.card_bg).toBeNull();
    expect((await edit({ jobId: a.jobId, cardBg: 20 }, { actor })).ok).toBe(true);
    expect((await db().selectFrom("jobs").select("card_bg").where("id", "=", a.jobId).executeTakeFirstOrThrow()).card_bg).toBe(20);
    expect((await edit({ jobId: a.jobId, cardBg: null }, { actor })).ok).toBe(true);
    expect((await db().selectFrom("jobs").select("card_bg").where("id", "=", a.jobId).executeTakeFirstOrThrow()).card_bg).toBeNull();
  });

  it("refuses a picture outside 1 to 56 (the form; jobs.card_bg holds 1 to 40 since 0096 until a migration raises it), takes one past the old twenty, and an edit that never mentions it keeps it", async () => {
    const { actor } = await poster();
    const out = await post(body({ cardBg: 57 }), { actor });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.says).toMatch(/one of the pictures/);
    expect((await post(body({ cardBg: 22 }), { actor })).ok).toBe(true); // Coast, one of the 2026-11-27 photos
    expect((await post(body({ cardBg: 40 }), { actor })).ok).toBe(true); // Rickroll, the last the column takes until a migration raises it
    const a = codeOf(await post(body({ cardBg: 2 }), { actor }));
    expect((await edit({ jobId: a.jobId, price: "95000" }, { actor })).ok).toBe(true);
    expect((await db().selectFrom("jobs").select("card_bg").where("id", "=", a.jobId).executeTakeFirstOrThrow()).card_bg).toBe(2);
  });

  it("the form says nothing of the picture without the picker, '' for none, the number when picked", () => {
    const f = (pairs: [string, string][]) => { const d = new FormData(); for (const [k, v] of pairs) d.append(k, v); return bodyFrom(d).cardBg; };
    expect(f([["title", "x"]])).toBeUndefined();
    expect(f([["cardBg", ""]])).toBeNull();
    expect(f([["cardBg", "4"]])).toBe("4");
  });
});
