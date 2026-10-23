import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { networkEdges, capabilityOfNetwork, platformLines, layoutMap, concentration } from "../network-queries";
import { offer, confirm as confirmVouch } from "@/modules/vouches/acts/vouch";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { consensusDoor, priceBoard, settledPrices } from "@/modules/prices/consensus-queries";
import { pulse } from "@/modules/jobs/queries";
import { dayEdge } from "@/core/params";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute(); }
async function job(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price = "1000") {
  const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await accept({ jobId: j.jobId }, { actor: holder.actor });
  await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
}

describe("the network screen's reads", () => {
  it("a vouch line obeys the field and date filters; the readings and the map come from the same rows", async () => {
    await fields();
    const me = await company("Me"); const a = await company("A"); const b = await company("B"); const w = await company("W");
    await job(me, a, "4000"); await job(a, b); await job(me, b, "1000");
    shows(await offer({ toCompanyId: me.co.id, fieldId: "PR", year: 2026 }, { actor: w.actor }));
    const vid = (await db().selectFrom("vouches").select("id").where("from_company_id", "=", w.co.id).executeTakeFirstOrThrow()).id;
    await confirmVouch({ vouchId: vid }, { actor: me.actor });
    expect((await networkEdges(me.co.id)).map((e) => [e.name, e.kind])).toEqual([["A", "solid"], ["B", "solid"], ["W", "dotted"]]);
    expect((await networkEdges(me.co.id)).find((e) => e.name === "W")!.fields).toEqual(["PR"]);
    expect((await networkEdges(me.co.id, { field: "FE" })).map((e) => e.name)).toEqual([]); // the vouch is in PR
    expect((await networkEdges(me.co.id, { to: new Date(Date.now() - 86400_000) })).map((e) => e.name)).toEqual([]); // confirmed today
    expect((await networkEdges(me.co.id, { minPrice: 2000n })).map((e) => e.name)).toEqual(["A"]); // a vouch has no size, so a size bar drops it (QA row 32)
    const cap = await capabilityOfNetwork(me.co.id);
    expect(cap.find((c) => c.field_id === "PR")).toMatchObject({ people: 2 });
    const pl = await platformLines();
    expect(pl.lines).toBeGreaterThanOrEqual(3);
    const edges = await networkEdges(me.co.id);
    const m = layoutMap({ id: me.co.id, handle: me.co.handle, name: "Me" }, edges, [], () => "#000");
    expect(m.nodes.map((n) => n.kind)).toEqual(["me", "solid", "solid", "dotted"]);
    const c = concentration(edges, "GBP");
    expect(c.top.map((t) => [t.name, Math.round(t.share * 100)])).toEqual([["A", 80], ["B", 20]]);
    expect(c.concentrated).toBe(true);
    const door = await consensusDoor();
    expect(door.settled).toBeGreaterThanOrEqual(3);
    const board = await priceBoard();
    expect(board.rows.find((r) => r.id === "PR")!.cells.at(-1)).toBeGreaterThanOrEqual(3);
    const sp = await settledPrices({ field: "PR" });
    expect(sp.byField.get("PR")!.length).toBeGreaterThanOrEqual(3);
  });
});

describe("the network's date filter in the member's zone (QA row 48)", () => {
  it("a job taken at 00:30 in Kolkata on the 18th is in from=18, not in to=17", async () => {
    await fields();
    const me = await company("Zone"); const other = await company("Zoned");
    await job(me, other);
    await db().updateTable("jobs").set({ accepted_at: new Date("2026-10-17T19:00:00Z") }).where("holder_company_id", "=", other.co.id).execute();
    const range = (from?: string, to?: string) => networkEdges(me.co.id, { from: dayEdge(from, "Asia/Kolkata", "start"), to: dayEdge(to, "Asia/Kolkata", "end") });
    expect((await range("2026-10-18", "2026-10-18")).map((e) => e.name)).toEqual(["Zoned"]);
    expect((await range(undefined, "2026-10-17")).map((e) => e.name)).toEqual([]);
  });
});

describe("Home's relationships read the network's lines", () => {
  it("count each pair of companies once, whichever side posted (QA row 55)", async () => {
    await fields();
    const a = await company("PA"); const b = await company("PB"); const c = await company("PC");
    const rel0 = (await pulse(null)).relationships; const lines0 = (await platformLines()).lines;
    await job(a, b); await job(b, a); await job(a, c);
    expect((await pulse(null)).relationships - rel0).toBe(2);
    expect((await pulse(null)).relationships - rel0).toBe((await platformLines()).lines - lines0);
    expect((await pulse(a.actor)).relationships - rel0).toBe(2);
  });
});
