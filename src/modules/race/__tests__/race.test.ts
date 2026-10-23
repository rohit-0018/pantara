import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { boards, standing, faceFor } from "../queries";
import { optIn, optOut } from "../acts/opt";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the race", () => {
  it("a company with no confirmed work has no rank; opting in is required; only counterparty confirmations move it", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await company("A"); const b = await company("B");
    expect((await optIn({}, { actor: b.actor })).ok).toBe(true);
    expect((await boards()).height.map((r) => r.name)).not.toContain("B");
    expect(await standing(b.co.id)).toMatchObject({ optedIn: true, height: null });
    const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    await accept({ jobId: j.jobId }, { actor: b.actor }); await deliver({ jobId: j.jobId }, { actor: b.actor }); await confirm({ jobId: j.jobId }, { actor: b.actor });
    expect((await boards()).height.map((r) => r.name)).not.toContain("B"); // one side confirmed: nothing moves
    await confirm({ jobId: j.jobId }, { actor: a.actor });
    expect((await boards()).height.map((r) => [r.name, r.height])).toContainEqual(["B", 1]);
    expect((await boards()).breadth.find((r) => r.name === "B")!.breadth).toBe(1);
    expect((await standing(b.co.id)).height).toBeGreaterThanOrEqual(1);
    await optOut({}, { actor: b.actor });
    expect((await boards()).height.map((r) => r.name)).not.toContain("B");
    expect(faceFor(74)).toBeNull(); expect(faceFor(75)).toBe("Cornerstone"); expect(faceFor(200)).toBe("Pillar");
  });

  it("a standing shows only where the record's score audience lets this viewer see it, and a hidden one breaks no tie (P1-2)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company("RP"); const hid = await company("RH"); const pub = await company("RU"); const third = await company("RT");
    for (const h of [hid, pub]) {
      expect((await optIn({}, { actor: h.actor })).ok).toBe(true);
      const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
      await accept({ jobId: j.jobId }, { actor: h.actor }); await deliver({ jobId: j.jobId }, { actor: h.actor }); await confirm({ jobId: j.jobId }, { actor: h.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
    }
    await db().updateTable("companies").set({ score: 95, score_audience: "counterparties" }).where("id", "=", hid.co.id).execute();
    await db().updateTable("companies").set({ score: 30 }).where("id", "=", pub.co.id).execute();
    const seenBy = async (actor: typeof third.actor | null) => (await boards(20, actor)).height.filter((r) => ["RH", "RU"].includes(r.name)).map((r) => [r.name, r.score]);
    expect(await seenBy(third.actor)).toEqual([["RU", 30], ["RH", null]]); // a member: the counterparty-only 95 is neither shown nor used to rank
    expect(await seenBy(null)).toEqual([["RU", 30], ["RH", null]]);
    expect(await seenBy(poster.actor)).toEqual([["RH", 95], ["RU", 30]]); // its counterparty sees it, and it ranks
    expect(await seenBy(hid.actor)).toContainEqual(["RH", 95]); // its own record
  });

  it("a job posted by a demo company lifts no real company on any board; a demo company's own work still ranks it (24 E-16)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const tag = `rd${Date.now().toString(36)}`;
    const fake = await company(`${tag} Fake`); const real = await company(`${tag} Real`); const dh = await company(`${tag} DemoHolder`);
    const settle = async (poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>) => {
      const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
      await accept({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
    };
    for (const x of [real, dh]) expect((await optIn({}, { actor: x.actor })).ok).toBe(true);
    await settle(fake, real); await settle(fake, dh);
    await db().updateTable("companies").set({ demo: true }).where("id", "in", [fake.co.id, dh.co.id]).execute();
    const h = (await boards(1000)).height;
    expect(h.map((r) => r.name)).not.toContain(`${tag} Real`);
    expect(h.find((r) => r.name === `${tag} DemoHolder`)).toMatchObject({ height: 1, demo: true });
  });
});

describe("the field's bands (pantara1 race)", () => {
  it("cuts the rows after the podium at the widest real gaps, labels each band by its own values, and says one value once", async () => {
    const { bands } = await import("../race-queries");
    const rows = [143, 86, 72, 55, 43, 42, 38, 33, 32, 32, 30].map((v) => ({ v }));
    const b = bands(rows, (r) => r.v, (r) => String(r.v));
    expect(b.map((x) => [x.from, x.label, x.one])).toEqual([[3, "55", true], [4, "43 — 42", false], [6, "38", true], [7, "33 — 30", false]]);
    expect(bands([{ v: 9 }, { v: 9 }, { v: 9 }, { v: 9 }, { v: 9 }], (r) => r.v, (r) => String(r.v))).toEqual([{ from: 3, label: "9", one: true }]); // no gap, no cut
    expect(bands(rows.slice(0, 3), (r) => r.v, (r) => String(r.v))).toEqual([]);
  });
});
