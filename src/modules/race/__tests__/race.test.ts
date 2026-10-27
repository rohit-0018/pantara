import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { boards, standing, faceFor } from "../queries";
import { optIn, optOut } from "../acts/opt";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { create as createProject } from "@/modules/projects/acts/project";
import { faceSql } from "@/core/faces";
import { pastEnd, boardsFor } from "../ui/boards";
import { actorFor, makeCompany, makePerson, shows, rerunMigration } from "../../../../tests/setup/helpers";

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
    expect(faceFor(74)).toBeNull(); expect(faceFor(75)).toBe("Iron"); expect(faceFor(125)).toBe("Verdigris"); expect(faceFor(200)).toBe("Gold");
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

const PR = () => db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
const postBy = async (poster: { actor: Awaited<ReturnType<typeof actorFor>> }, currency = "GBP") => shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency, deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
const finish = async (jobId: string, poster: { actor: Awaited<ReturnType<typeof actorFor>> }, holder: { actor: Awaited<ReturnType<typeof actorFor>> }) => {
  await accept({ jobId }, { actor: holder.actor }); await deliver({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
};

describe("the boards as the prototype reads them (Week 3 close, A1–A3)", () => {
  it("Chain counts finished projects: a project with a step still open is carried, not finished, until every live step is confirmed", async () => {
    await PR();
    const tag = `ch${Date.now().toString(36)}`;
    const owner = await company(`${tag} Owner`); const b = await company(`${tag} B`); const c = await company(`${tag} C`);
    await optIn({}, { actor: b.actor });
    const j1 = await postBy(owner); const j2 = await postBy(owner);
    expect((await createProject({ title: "Two steps", jobIds: [j1.jobId, j2.jobId] }, { actor: owner.actor })).ok).toBe(true);
    await finish(j1.jobId, owner, b);
    const mid = (await boards(1000)).chain.find((r) => r.name === `${tag} B`)!;
    expect([mid.landed, mid.carried, mid.projects]).toEqual([0, 1, [{ closed: false, mine: 1, total: 2 }]]);
    await finish(j2.jobId, owner, c); // the other step, by another company: the project finished, and B carried a job inside it
    const done = (await boards(1000)).chain.find((r) => r.name === `${tag} B`)!;
    expect([done.landed, done.carried]).toEqual([1, 1]);
    expect(boardsFor({ currencies: [] }).find((x) => x.id === "chain")!.quantity).toBe("projects finished");
  });

  it("Flow is what was paid out to the holder after the fee, once the rail confirmed it, each currency its own board and none converted", async () => {
    await PR();
    const tag = `fl${Date.now().toString(36)}`;
    const poster = await company(`${tag} Poster`); const h = await company(`${tag} Holder`);
    await optIn({}, { actor: h.actor });
    const hold = async (jobId: string, currency: string, payee: bigint, ref: string | null) => db().insertInto("holds").values({ id: crypto.randomUUID(), job_id: jobId, payer_company_id: poster.co.id, payee_company_id: h.co.id, amount: 1000n, currency, rail: "manual", state: "released", fee_minor: 1000n - payee, payee_minor: payee, rail_release_ref: ref, released_at: new Date() }).execute();
    for (const [cur, net, ref] of [["GBP", 880n, "r1"], ["USD", 940n, "r2"], ["USD", 500n, null]] as const) { const j = await postBy(poster, cur); await finish(j.jobId, poster, h); await hold(j.jobId, cur, net, ref); }
    const b = await boards(1000);
    const row = b.height.find((r) => r.name === `${tag} Holder`)!;
    expect(row.flow).toEqual({ GBP: 880n, USD: 940n }); // the fee is not counted, and a release the rail has not confirmed is not paid out
    expect(b.currencies).toEqual(expect.arrayContaining(["GBP", "USD"]));
    expect(b.flow.USD!.map((r) => r.name)).toContain(`${tag} Holder`);
    const usd = boardsFor({ cur: "USD", currencies: b.currencies }).find((x) => x.id === "flow")!;
    expect([usd.list, usd.quantity, usd.value(row)]).toEqual(["flow:USD", "paid out in USD", "$9.40"]);
  });

  it("Height discounted counts the k-th job for the same client as 1/k, and reorders the board", async () => {
    await PR();
    const tag = `wh${Date.now().toString(36)}`;
    const p1 = await company(`${tag} P1`); const p2 = await company(`${tag} P2`); const deep = await company(`${tag} A deep`); const wide = await company(`${tag} B wide`);
    for (const x of [deep, wide]) await optIn({}, { actor: x.actor });
    for (const [poster, holder] of [[p1, deep], [p1, deep], [p1, wide], [p2, wide]] as const) await finish((await postBy(poster)).jobId, poster, holder);
    const b = await boards(1000);
    const mine = (list: typeof b.height) => list.filter((r) => r.name.startsWith(tag)).map((r) => [r.name, r.height, r.weighted]);
    expect(mine(b.height)).toEqual([[`${tag} A deep`, 2, 1.5], [`${tag} B wide`, 2, 2]]); // equal height: the name breaks the tie
    expect(mine(b.weighted)).toEqual([[`${tag} B wide`, 2, 2], [`${tag} A deep`, 2, 1.5]]);
    expect(boardsFor({ weighted: true, currencies: [] })[0]).toMatchObject({ list: "weighted", href: "/race?w=1" });
  });

  it("a board opens 12, then 36, 120 and the whole of it; a step it does not offer is refused by name", () => {
    expect(pastEnd(undefined, 12, 50)).toMatchObject({ cap: 12, next: 36, rungs: [12, 36, 50], refused: null });
    expect(pastEnd("36", 12, 50)).toMatchObject({ cap: 36, next: 50 });
    expect(pastEnd("50", 12, 50)).toMatchObject({ cap: 50, next: null });
    expect(pastEnd("7", 12, 50)).toMatchObject({ cap: 12, refused: "7" });
    expect(pastEnd(undefined, 12, 5)).toMatchObject({ cap: 12, next: null, rungs: [12] });
  });
});

describe("faces (Week 3 close, A4)", () => {
  it("a company on the Race with 75 confirmed jobs wears Iron wherever its row is read; off the Race, under 75, or not active, it wears none", async () => {
    await PR();
    const tag = `fc${Date.now().toString(36)}`;
    const poster = await company(`${tag} Poster`); const h = await company(`${tag} Holder`);
    await db().insertInto("jobs").values(Array.from({ length: 75 }, (_, i) => ({ id: crypto.randomUUID(), code: `J-PR${tag.slice(-4).toUpperCase()}${i}`, company_id: poster.co.id, holder_company_id: h.co.id, field_id: "PR", title: "Work", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }))).execute();
    const face = async () => (await db().selectFrom("companies as c").select(faceSql("c.id").as("face")).where("c.id", "=", h.co.id).executeTakeFirstOrThrow()).face;
    expect(await face()).toBeNull(); // not on the Race: no face
    await optIn({}, { actor: h.actor });
    expect(await face()).toBe("Iron");
    expect((await db().selectFrom("companies as c").select(faceSql("c.id").as("face")).where("c.id", "=", poster.co.id).executeTakeFirstOrThrow()).face).toBeNull();
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", h.co.id).execute();
    expect(await face()).toBeNull(); // off the boards while not active, so no face either
  });
});

describe("demo companies on the Race (Week 3 close, A5)", () => {
  it("0064 opts every demo company in and leaves a real company's choice alone", async () => {
    const real = await company("A5 Real"); const demo = await company("A5 Demo");
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    await rerunMigration("0064_race_demo_opt_in");
    const opted = Object.fromEntries((await db().selectFrom("companies").select(["id", "race_opt_in"]).where("id", "in", [real.co.id, demo.co.id]).execute()).map((r) => [r.id, r.race_opt_in]));
    expect(opted).toEqual({ [demo.co.id]: true, [real.co.id]: false });
  });
});
