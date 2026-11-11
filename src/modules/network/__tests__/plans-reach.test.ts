import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { edgesFor, reach, reachDepth, shortestPath, mutualsWith } from "../queries";
import { networkEdges } from "../network-queries";
import { routesTo, reachFacts, introAllowance, introsThisMonth, linksOf, linkBetween } from "../routes";
import { reachSays } from "../ui/Readings";
import { askIntroduction } from "../acts/network";
import { reachWords } from "@/core/plan-shape";
import { requestsFor } from "@/modules/messages/queries";
import { respondToRequest } from "@/modules/messages/acts/conversations";
import { offer, confirm as confirmVouch } from "@/modules/vouches/acts/vouch";
import { updateCompany } from "@/modules/companies/acts/company";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows, makeRoom, acceptNow } from "../../../../tests/setup/helpers";

type Co = Awaited<ReturnType<typeof company>>;
async function company(name: string, plan = "standard") {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  await db().updateTable("companies").set({ plan }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute(); }
async function job(poster: Co, holder: Co, o: { price?: string; currency?: "GBP" | "EUR"; finish?: boolean } = {}) {
  const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: o.price ?? "1000", currency: o.currency ?? "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
  if (o.finish ?? true) { await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor }); }
  return j;
}
async function vouch(from: Co, to: Co) {
  shows(await offer({ toCompanyId: to.co.id, fieldId: "PR", year: 2026 }, { actor: from.actor }));
  const id = (await db().selectFrom("vouches").select("id").where("from_company_id", "=", from.co.id).where("to_company_id", "=", to.co.id).executeTakeFirstOrThrow()).id;
  shows(await confirmVouch({ vouchId: id }, { actor: to.actor }));
}
async function seat(societyId: string, ...cos: Co[]) { await db().insertInto("society_members").values(cos.map((c) => ({ society_id: societyId, company_id: c.co.id, role: "member" }))).onConflict((oc) => oc.doNothing()).execute(); }
const names = (r: { routes: { name: string }[][] }) => r.routes.map((x) => x.map((s) => s.name).join(" > "));

describe("network reach by plan (Pantara-Plans.pdf p3 \"How far your network reaches\")", () => {
  it("Free reaches who it worked with, Operator one introduction out, House two; the path search stops at the same depth and the words match", async () => {
    // @spec Plans p3; SPEC §The network · 3, 4
    await fields();
    const [a, b, c, d] = await Promise.all([company("Chain A"), company("Chain B"), company("Chain C"), company("Chain D")]);
    await job(a!, b!); await job(b!, c!); await job(c!, d!);
    expect(await reachDepth(a!.co.id)).toBe(1);
    expect((await reach(a!.co.id, await reachDepth(a!.co.id))).map((x) => x.name)).toEqual(["Chain B"]);
    expect(await shortestPath(a!.co.id, c!.co.id, 1)).toBeNull();
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", a!.co.id).execute();
    expect(await reachDepth(a!.co.id)).toBe(2);
    expect((await shortestPath(a!.co.id, c!.co.id, 2))!.map((x) => x.name)).toEqual(["Chain A", "Chain B", "Chain C"]);
    expect(await shortestPath(a!.co.id, d!.co.id, 2)).toBeNull();
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", a!.co.id).execute();
    expect(await reachDepth(a!.co.id)).toBe(3);
    expect((await reach(a!.co.id, 3)).map((x) => x.hops)).toEqual([1, 2, 3]);
    expect([1, 2, 3].map(reachWords)).toEqual(["People you have worked with", "One introduction out", "Two introductions out"]);
    expect(reachSays(2)).toContain("reaches one introduction out");
  });
});

describe("introduction requests a month (Plans p3)", () => {
  it("Free has none, Operator ten in a calendar month (the onward step is not counted), House no limit", async () => {
    // @spec Plans p3 "Introduction requests and matches a month"; SPEC §The network · 5
    await fields();
    const me = await company("Asker"); const mid = await company("Middle"); const far = await Promise.all(Array.from({ length: 11 }, (_, i) => company(`Far ${i}`)));
    await job(me, mid); for (const f of far) await job(mid, f);
    const ask = (i: number) => askIntroduction({ viaCompanyId: mid.co.id, toCompanyId: far[i]!.co.id, body: "Please" }, { actor: me.actor });
    const free = await ask(0);
    expect(free).toMatchObject({ ok: false, code: "plan" });
    expect(free.says).toContain("come with Operator");
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", me.co.id).execute();
    const first = await ask(0);
    expect(first.ok && first.says).toContain("1 of 10 this month");
    // the middle company passing it on writes a second request from the asker; it is not a second ask
    shows(await respondToRequest({ requestId: (await requestsFor(mid.co.id))[0]!.id, decision: "accept" }, { actor: mid.actor }));
    expect(await introsThisMonth(db(), me.co.id)).toBe(1);
    for (let i = 1; i < 10; i++) expect((await ask(i)).ok).toBe(true);
    const over = await ask(10);
    expect(over).toMatchObject({ ok: false, code: "cap" });
    expect(over.says).toMatch(/Operator allows 10 introduction requests a month and you have sent 10; the count starts again on .+ \(UTC\)\. House allows more\./);
    expect(await introsThisMonth(db(), me.co.id, new Date(Date.UTC(2099, 0, 15)))).toBe(0); // a new month starts at zero
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", me.co.id).execute();
    expect(await introAllowance(db(), me.co.id)).toMatchObject({ allowance: null, used: 10, up: null });
    expect((await ask(10)).ok).toBe(true);
  });
});

describe("how do I reach this person? (Plans p4)", () => {
  it("routes run strongest first: work, then a vouch, then a shared society; Free gets none, Operator one introduction, House two", async () => {
    // @spec Plans p4 "How do I reach this person?"
    await fields();
    const me = await company("Me", "operator"); const t = await company("Target");
    const w = await company("Worker"); const v = await company("Voucher"); const s = await company("Seatmate");
    await job(me, w); await job(w, t); // work on both sides
    await job(me, v); await vouch(v, t); // work, then a vouch
    const ours = await makeRoom(s.co.id); await seat(ours, me, s); const theirs = await makeRoom(t.co.id); await seat(theirs, s, t); // a room each side
    expect(names(await routesTo(me.co.id, t.co.id, 1))).toEqual(["Worker > Target", "Voucher > Target", "Seatmate > Target"]);
    expect((await routesTo(me.co.id, t.co.id, 1)).routes[1]!.map((x) => x.by)).toEqual(["work", "vouch"]);
    expect(await routesTo(me.co.id, t.co.id, 0)).toEqual({ direct: null, routes: [] });
    expect((await routesTo(me.co.id, w.co.id, 1)).direct).toBe("work");
    // two introductions out, for House only
    const x = await company("Next"); const y = await company("Far end");
    await job(w, x); await job(x, y);
    expect(names(await routesTo(me.co.id, y.co.id, 1))).toEqual([]);
    expect(names(await routesTo(me.co.id, y.co.id, 2))).toEqual(["Worker > Next > Far end"]);
  });

  it("never draws a route, a reach or a company in common through a company that hid its connections", async () => {
    // @spec Plans p4 "Nobody is shown a route through someone who has hidden their connections"
    await fields();
    const me = await company("Me", "house"); const h = await company("Hider"); const t = await company("Target"); const other = await company("Other", "operator");
    await job(me, h); await job(h, t); await job(other, h);
    const room = await makeRoom(h.co.id); await seat(room, h, t);
    expect(names(await routesTo(me.co.id, t.co.id, 1))).toEqual(["Hider > Target"]);
    shows(await updateCompany({ hideConnections: true }, { actor: h.actor }));
    expect(names(await routesTo(me.co.id, t.co.id, 2))).toEqual([]);
    expect((await reach(me.co.id, 3)).map((r) => r.name)).toEqual(["Hider"]); // its own line stays; nothing past it
    expect((await mutualsWith(other.co.id, me.co.id)).named).toEqual([]); // Hider worked with both, and is not shown
    expect(await askIntroduction({ viaCompanyId: h.co.id, toCompanyId: t.co.id, body: "Please" }, { actor: me.actor })).toMatchObject({ ok: false, code: "no-path" });
    expect((await reachFacts(other.co.id, h.co.id, other.actor)).hidden).toBe(true);
  });

  it("a company that is not active is no link to pass through: the map's reach and the path finder agree (review W3-close)", async () => {
    await fields();
    const me = await company("Me", "house"); const a = await company("Worker"); const m = await company("Middle"); const far = await company("Far end");
    await job(me, a); await job(a, m); await job(m, far);
    expect((await reach(me.co.id, 3)).map((r) => r.name)).toEqual(["Worker", "Middle", "Far end"]);
    await db().updateTable("companies").set({ state: "restricted" }).where("id", "=", m.co.id).execute();
    expect((await reach(me.co.id, 3)).map((r) => r.name)).toEqual(["Worker"]);
    expect(names(await routesTo(me.co.id, far.co.id, 2))).toEqual([]);
    await db().updateTable("companies").set({ state: "active" }).where("id", "=", m.co.id).execute();
    await db().updateTable("companies").set({ state: "restricted" }).where("id", "=", a.co.id).execute();
    expect((await reach(me.co.id, 3)).map((r) => r.name)).toEqual(["Worker"]); // its own counterparty stays by name, nothing past it
    expect(names(await routesTo(me.co.id, m.co.id, 1))).toEqual([]);
  });

  it("says what the two have in common and whether the target takes messages; with no route, the room or the work that would meet them", async () => {
    // @spec Plans p4 (for each route; where no route exists)
    await fields();
    const me = await company("Me", "operator"); const t = await company("Target");
    await db().insertInto("company_fields").values([{ company_id: me.co.id, field_id: "PR", kind: "worked" }, { company_id: t.co.id, field_id: "PR", kind: "worked" }, { company_id: t.co.id, field_id: "FE", kind: "worked" }]).execute();
    const shared = await makeRoom(t.co.id); await seat(shared, me, t);
    const theirs = await makeRoom(t.co.id); await seat(theirs, t);
    await db().updateTable("persons").set({ contact_rule: "worked_with" }).where("id", "=", t.p.id).execute();
    const f = await reachFacts(me.co.id, t.co.id, me.actor);
    expect(f.fields.map((x) => x.id)).toEqual(["PR"]);
    expect(f.societies.map((x) => x.id)).toEqual([shared]);
    expect(f.contact).toBe("They take messages only from companies they have worked with; an introduction request still reaches them, without your note.");
    expect(f.rooms.map((x) => x.id)).toEqual([theirs]);
    expect(f.bricks.map((x) => x.id)).toEqual(["FE"]);
    expect((await routesTo(me.co.id, t.co.id, 1)).direct).toBe("society"); // sitting in the same room is a link already
  });

  it("one press asks the first link over a vouch or a shared society, not only over work", async () => {
    // @spec Plans p4 "One press sends an introduction request to the first link"
    await fields();
    const me = await company("Me", "operator"); const v = await company("Voucher"); const t = await company("Target"); const s = await company("Seat");
    await vouch(me, v); await vouch(v, t);
    expect((await askIntroduction({ viaCompanyId: v.co.id, toCompanyId: t.co.id, body: "Please" }, { actor: me.actor })).ok).toBe(true);
    const room = await makeRoom(s.co.id); await seat(room, me, s, t);
    expect((await askIntroduction({ viaCompanyId: s.co.id, toCompanyId: t.co.id, body: "Please" }, { actor: me.actor })).ok).toBe(true);
  });
});

describe("the map's lines (SPEC l.124-128) and its smallest-job filter (Q23)", () => {
  it("a vouched pair stays dotted on an accepted job and turns solid once both tick one", async () => {
    // @spec §Vouches · 5, 8
    await fields();
    const me = await company("Me"); const v = await company("Voucher");
    await vouch(v, me);
    const j = await job(me, v, { finish: false });
    expect((await edgesFor(me.co.id)).map((e) => [e.name, e.kind, e.jobs])).toEqual([["Voucher", "dotted", 1]]);
    await deliver({ jobId: j.jobId }, { actor: v.actor }); await confirm({ jobId: j.jobId }, { actor: v.actor });
    expect((await edgesFor(me.co.id))[0]!.kind).toBe("dotted"); // one tick is not both
    await confirm({ jobId: j.jobId }, { actor: me.actor });
    expect((await edgesFor(me.co.id))[0]!.kind).toBe("solid");
  });

  it("compares the smallest job within the chosen currency", async () => {
    // @spec §The network · 8 (filter by size of job)
    await fields();
    const me = await company("Me"); const g = await company("Pounds"); const e = await company("Euros");
    await job(me, g, { price: "500" }); await job(me, e, { price: "5000", currency: "EUR" });
    expect((await networkEdges(me.co.id, { minPrice: 1000n, minCurrency: "GBP" })).map((x) => x.name)).toEqual([]); // the €50 job never clears a £10 bar
    expect((await networkEdges(me.co.id, { minPrice: 1000n, minCurrency: "EUR" })).map((x) => x.name)).toEqual(["Euros"]);
    expect((await reach(me.co.id, 1, { minPrice: 400n, minCurrency: "GBP" })).map((x) => x.name)).toEqual(["Pounds"]);
  });
});

describe("links read under the cap (review W3-close)", () => {
  it("a cut is spent on distinct companies in id order, and a named pair in a room bigger than the cap is still linked", async () => {
    await fields();
    const [me, p1, p2] = await Promise.all([company("Cap me"), company("Cap P1"), company("Cap P2")]);
    await job(me, p1); await job(me, p1); await job(me, p1); await job(me, p2);
    expect([...((await linksOf(db(), me.co.id, [me.co.id], undefined, 2)).get(me.co.id) ?? new Map()).keys()].sort()).toEqual([p1.co.id, p2.co.id].sort());
    const crowd = await Promise.all([1, 2, 3, 4].map((i) => company(`Crowd ${i}`)));
    const room = await makeRoom(me.co.id); await seat(room, me, ...crowd);
    const last = crowd.map((c) => c.co.id).sort().at(-1)!;
    expect((await linksOf(db(), me.co.id, [me.co.id], [last], 2)).get(me.co.id)?.get(last)).toBe("society");
    expect(await linkBetween(db(), me.co.id, me.co.id, last)).toBe("society");
  });
});
