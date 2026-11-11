import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: (to: string) => { throw new Error(`redirect ${to}`); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import NetworkPage from "@/app/(member)/network/page";
import { NetworkMap } from "../ui/NetworkMap";
import { Tools, smallestJob } from "../ui/Tools";
import { db } from "@/core/db/client";
import { edgesFor, reach, reachDepth, shortestPath, gaps, availableNow } from "../queries";
import { reachSays } from "../ui/Readings";
import { askIntroduction, setAvailability } from "../acts/network";
import { handleOf } from "../schema";
import { pair } from "@/modules/pairs/queries";
import { openTo } from "@/modules/pairs/acts/access";
import { requestsFor, requestsSentBy } from "@/modules/messages/queries";
import { respondToRequest } from "@/modules/messages/acts/conversations";
import { offer, confirm as confirmVouch } from "@/modules/vouches/acts/vouch";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows, makeRoom, acceptNow } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute(); }
async function job(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price = "1000", finish = true) {
  const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
  if (finish) { await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor }); }
  return j;
}

describe("the network", () => {
  it("edges come from accepted jobs and count the settled ones (a vouch is dotted); reach is bounded; the shortest path is real; gaps name the fields; an introduction is a request", async () => {
    // @spec §The network · 1–6, U1–U4
    await fields();
    const me = await company("Me"); const a = await company("A"); const b = await company("B"); const c = await company("C"); const d = await company("D"); const v = await company("V"); const w = await company("W");
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", me.co.id).execute(); // introductions come with Operator (Plans p3)
    await job(me, a); await job(me, a, "5000"); await job(a, b); await job(b, c); await job(c, d);
    await job(me, v, "100", false); // accepted, never confirmed: a line, nothing settled on it (SPEC §The network · 2)
    for (const from of [v, w]) { // V vouches on top of its job; W only vouches
      shows(await offer({ toCompanyId: me.co.id, fieldId: "PR", year: 2026 }, { actor: from.actor }));
      const vid = (await db().selectFrom("vouches").select("id").where("from_company_id", "=", from.co.id).executeTakeFirstOrThrow()).id;
      await confirmVouch({ vouchId: vid }, { actor: me.actor });
    }
    const edges = await edgesFor(me.co.id);
    expect(edges.map((e) => [e.name, e.kind, e.jobs, e.settled])).toEqual([["A", "solid", 2, 2], ["V", "dotted", 1, 0], ["W", "dotted", 0, 0]]); // V vouched and nothing is ticked by both yet: still dotted (SPEC l.124-128)
    expect(edges[0]!.total).toBe(6000n);
    expect(edges[0]!.totals).toEqual({ GBP: 6000n }); // per currency, never summed across them
    // a filter narrows lines, never their kind: V has a job (below the bar), so it drops out rather than reading as a vouch with no job
    // yet; W only ever vouched, so its dotted line stays (walkthrough 22 F, S-7)
    const narrowed = await edgesFor(me.co.id, { minPrice: 2000n });
    expect(narrowed.map((e) => [e.name, e.kind])).toEqual([["A", "solid"], ["W", "dotted"]]);
    const r = await reach(me.co.id);
    expect(r.map((x) => [x.name, x.hops])).toEqual([["A", 1], ["V", 1], ["B", 2], ["C", 3]]); // the accepted job with V is a line too; D is four hops away: out of bounds; W (vouch only) is not reached
    // a narrowed map's outer rings narrow too: over jobs of £20 or more only A is reached, its £10 job with B is not crossed (QA row 32)
    expect((await reach(me.co.id, 3, { minPrice: 2000n })).map((x) => [x.name, x.hops])).toEqual([["A", 1]]);
    expect((await reach(me.co.id, 3, { field: "FE" }))).toEqual([]);
    expect(await shortestPath(me.co.id, d.co.id)).toBeNull(); // four hops: past the furthest plan's reach (House, three)
    expect(await shortestPath(me.co.id, c.co.id)).toMatchObject([{ name: "Me" }, { name: "A" }, { name: "B" }, { name: "C" }]);
    expect(await shortestPath(me.co.id, v.co.id)).toMatchObject([{ name: "Me" }, { name: "V" }]); // the same line the map draws
    expect(await shortestPath(me.co.id, w.co.id)).toBeNull(); // a vouch is not a path
    expect((await gaps(me.co.id)).map((g) => g.id)).toContain("FE");
    expect((await gaps(me.co.id)).map((g) => g.id)).not.toContain("PR");
    expect(await askIntroduction({ viaCompanyId: b.co.id, toCompanyId: c.co.id, body: "Please" }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-counterparty" });
    expect(await askIntroduction({ viaCompanyId: w.co.id, toCompanyId: c.co.id, body: "Please" }, { actor: me.actor })).toMatchObject({ ok: false, code: "no-path" }); // a vouch links me to W (Plans p4); W has no link to C
    expect(await askIntroduction({ viaCompanyId: a.co.id, toCompanyId: d.co.id, body: "Please" }, { actor: me.actor })).toMatchObject({ ok: false, code: "no-path" });
    const asked = await askIntroduction({ viaCompanyId: a.co.id, toCompanyId: b.co.id, body: "We would like to meet B." }, { actor: me.actor });
    expect(asked.ok).toBe(true);
    expect((await requestsFor(a.co.id))[0]).toMatchObject({ kind: "introduction", state: "open", from_name: "Me" });
    // the one who asked lands on the request as sent and sees it there, waiting on A (25 T-13)
    const sent = (await requestsSentBy(me.co.id))[0]!;
    expect(sent).toMatchObject({ kind: "introduction", state: "open", to_name: "A", via_name: "B", body: "We would like to meet B." });
    expect(asked.ok && asked.href).toBe(`/inbox/requests#sent-${sent.id}`);
    expect(await requestsSentBy(a.co.id)).toEqual([]);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", a.p.id).execute()).map((n) => n.kind)).toContain("request.introduction");
  });

  it("availability is a stored flag others can see; the pair page is one query, readable by the parties unless opened", async () => {
    // @spec §The network · 7, U5; §Two companies together · 1–5, U1, U2, U4
    await fields();
    const me = await company("Me"); const them = await company("Them"); const other = await company("Other"); const stranger = await company("Stranger");
    expect((await setAvailability({ available: true, note: "Two engineers free in November", fields: ["PR"] }, { actor: them.actor })).ok).toBe(true);
    expect((await availableNow("PR")).map((x) => x.name)).toEqual(["Them"]);
    expect((await availableNow("FE")).map((x) => x.name)).toEqual([]);
    await job(me, them, "3000"); await job(them, me, "1000"); await job(me, other, "2000");
    const open = await job(me, them, "500", false);
    const p = (await pair(me.co.id, them.co.handle, me.actor))!;
    expect(p.counts).toMatchObject({ all: 3, done: 2, handedBack: 0 });
    expect(p.counts.largest).toMatchObject({ code: expect.any(String), price: 3000n });
    expect(p.counts.totals).toEqual({ GBP: 4000n });
    expect(p.waiting.map((w) => [w.code, w.waitsOnMe, w.waitsOnThem])).toEqual([[open.code, false, true]]);
    expect(Math.round(p.concentration.mine * 100)).toBe(67); // 4,000 of 6,000 confirmed volume
    expect(p.concentration.theirs).toBe(1);
    expect(await pair(me.co.id, them.co.handle, stranger.actor)).toBeNull();
    expect((await pair(me.co.id, them.co.handle, them.actor))!.party).toBe(true);
    // one side opening is not enough: the page opens as far as both allow (U4, third audit)
    const one = await openTo({ otherCompanyId: them.co.id, audience: "members" }, { actor: me.actor });
    expect(one.ok && one.says).toContain("once the other company does too");
    expect(await pair(me.co.id, them.co.handle, stranger.actor)).toBeNull();
    expect((await openTo({ otherCompanyId: me.co.id, audience: "members" }, { actor: them.actor })).ok).toBe(true);
    expect((await pair(me.co.id, them.co.handle, stranger.actor))!.party).toBe(false);
    expect(await pair(me.co.id, them.co.handle, null)).toBeNull();
    await openTo({ otherCompanyId: them.co.id, audience: "public" }, { actor: me.actor });
    expect(await pair(me.co.id, them.co.handle, null)).toBeNull(); // they said members
    await openTo({ otherCompanyId: me.co.id, audience: "public" }, { actor: them.actor });
    expect((await pair(me.co.id, them.co.handle, null))!.counts.done).toBe(2);
    await openTo({ otherCompanyId: me.co.id, audience: "parties" }, { actor: them.actor }); // either side closes it again
    expect(await pair(me.co.id, them.co.handle, stranger.actor)).toBeNull();
    // every surface naming both companies links to the pair page (U3): a grep
    for (const f of ["src/app/(member)/network/page.tsx", "src/modules/messages/ui/inbox/ThreadPane.tsx" /* the conversation pane the inbox page renders */, "src/app/(public)/record/[handle]/page.tsx", "src/app/(member)/jobs/[code]/page.tsx", "src/modules/jobs/ui/work/Counterparty.tsx" /* My Work cards (27 S-13) */]) {
      expect(readFileSync(join(process.cwd(), f), "utf8").includes("/with/") || readFileSync(join(process.cwd(), f), "utf8").includes("PairLink"), `${f} does not link to the shared page`).toBe(true);
    }
  });

  it("reach and the shortest path walk a dense, cyclic graph once per company, inside their bounds (P3-4)", async () => {
    // @spec §The network · 3, 4, U2, U3
    await fields();
    const ring = await Promise.all(Array.from({ length: 7 }, (_, i) => company(`Dense ${i}`)));
    // every pair has a line, so the old walk listed every simple path (7! of them); a visited set meets each company once
    for (let i = 0; i < ring.length; i++) for (let j = i + 1; j < ring.length; j++) await job(ring[i]!, ring[j]!, "1000", false); // accepted: a line
    const r = await reach(ring[0]!.co.id);
    expect(r.length).toBe(6);
    expect(r.every((x) => x.hops === 1 && x.via === null)).toBe(true);
    expect(await shortestPath(ring[0]!.co.id, ring[6]!.co.id)).toMatchObject([{ name: "Dense 0" }, { name: "Dense 6" }]);
    expect(await shortestPath(ring[0]!.co.id, ring[0]!.co.id)).toBeNull();
  });

  it("beyond the viewer's own lines, reach and paths walk only open work that is not hidden; a company out of the directory is not named (24 E-10, E-17, 25 T-11)", async () => {
    await fields();
    const me = await company("Me"); const a = await company("A"); const b = await company("B"); const c = await company("C"); const d = await company("D"); const e = await company("E"); const g = await company("G");
    await job(me, a, "1000", false); // the viewer's own accepted job: still a line for its own walk
    const ab = await job(a, b); await db().updateTable("jobs").set({ direct: true, visibility: "members" }).where("id", "=", ab.jobId).execute(); // a direct offer between two others
    await job(a, c, "1000", false); // accepted, not confirmed, between two others: open work whose page names the holder, so a line (25 T-11)
    const ad = await job(a, d); await db().updateTable("jobs").set({ visibility: "society", society_id: await makeRoom(a.co.id) }).where("id", "=", ad.jobId).execute(); // a room's job
    const ae = await job(a, e); await db().insertInto("record_hidden_jobs").values({ company_id: e.co.id, job_id: ae.jobId }).execute(); // hidden by its holder
    await job(a, g); // confirmed and public: the only line further out
    expect((await reach(me.co.id)).map((x) => [x.name, x.hops])).toEqual([["A", 1], ["C", 2], ["G", 2]]);
    for (const t of [b, d, e]) expect(await shortestPath(me.co.id, t.co.id)).toBeNull();
    expect((await shortestPath(me.co.id, c.co.id))!.map((x) => x.name)).toEqual(["Me", "A", "C"]);
    expect((await shortestPath(me.co.id, g.co.id))!.map((x) => x.name)).toEqual(["Me", "A", "G"]);
    // a company that left the directory: not listed beyond the first degree, and a step without a name in the middle of a path
    const h = await company("H"); await job(g, h);
    await db().updateTable("companies").set({ in_directory: false }).where("id", "in", [g.co.id]).execute();
    expect((await reach(me.co.id)).map((x) => x.name)).toEqual(["A", "C", "H"]); // G (out of the directory) is walked through, never named
    const p = (await shortestPath(me.co.id, h.co.id))!;
    expect(p.map((x) => x.name)).toEqual(["Me", "A", "a company not in the directory", "H"]);
    expect(p[2]!.handle).toBeNull();
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", a.co.id).execute();
    expect((await reach(me.co.id)).map((x) => x.name)).toContain("A"); // the viewer's own counterparty stays by name: its own work
  });

  it("a line runs both ways: the path and reach read the same from either end of an open job, accepted or confirmed (25 T-11)", async () => {
    // @spec §The network · 3, 4 ("a job you accepted is a line, and reach follows those lines")
    await fields();
    const hub = await company("Hub"); const solo = await company("Solo"); const aud = await company("Aud");
    await job(hub, solo, "1000", false); // accepted only, between Hub and Solo
    await job(hub, aud); // confirmed, between Hub and Aud
    expect((await shortestPath(solo.co.id, aud.co.id))!.map((x) => x.name)).toEqual(["Solo", "Hub", "Aud"]);
    expect((await shortestPath(aud.co.id, solo.co.id))!.map((x) => x.name)).toEqual(["Aud", "Hub", "Solo"]);
    expect((await reach(solo.co.id)).map((x) => [x.name, x.hops])).toEqual([["Hub", 1], ["Aud", 2]]);
    expect((await reach(aud.co.id)).map((x) => [x.name, x.hops])).toEqual([["Hub", 1], ["Solo", 2]]);
    // a direct offer stays a line only for its own two sides: neither outsider walks it, from either end
    const dx = await company("Dx"); const dj = await job(solo, dx, "1000", false);
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", dj.jobId).execute();
    expect(await shortestPath(aud.co.id, dx.co.id)).toBeNull();
    expect((await reach(dx.co.id)).map((x) => [x.name, x.hops])).toEqual([["Solo", 1], ["Hub", 2], ["Aud", 3]]); // its own direct line to Solo, then the open lines out
  });

  it("a handle is read as people copy it: a leading @, capitals or a pasted record address (25 T-12)", () => {
    expect(handleOf("@sol-okafor")).toBe("sol-okafor");
    expect(handleOf("  @@Sol-Okafor ")).toBe("sol-okafor");
    expect(handleOf("https://pantara.app/record/kestrel-audits?tab=history")).toBe("kestrel-audits");
    expect(handleOf("harbor-mint")).toBe("harbor-mint");
  });

  it("reach goes as far as the plan says: Free one step, Operator two, House three, and the page says the same (Plans p3; 25 T-25)", async () => {
    // @spec SCOPE §08.1 Premium (network reach by plan)
    await fields();
    const [a, b, c, d] = await Promise.all(["Chain A", "Chain B", "Chain C", "Chain D"].map((n) => company(n)));
    await job(a!, b!); await job(b!, c!); await job(c!, d!); // a line of confirmed open work: A–B–C–D
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", a!.co.id).execute();
    expect(await reachDepth(a!.co.id)).toBe(2);
    expect((await reach(a!.co.id, await reachDepth(a!.co.id))).map((x) => [x.name, x.hops])).toEqual([["Chain B", 1], ["Chain C", 2]]);
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", a!.co.id).execute();
    expect(await reachDepth(a!.co.id)).toBe(3);
    expect((await reach(a!.co.id, 3)).map((x) => x.hops)).toEqual([1, 2, 3]);
    expect(reachSays(2)).toContain("reaches one introduction out");
    expect(reachSays(3)).toContain("reaches two introductions out");
  });

  it("an introduction's note obeys each recipient's contact rule: the request arrives, the words only where they are welcome (27 S-9)", async () => {
    // @spec §Messages L345-347, L353 · U1 × §The network · 5
    await fields();
    const me = await company("Me"); const a = await company("A"); const b = await company("B");
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", me.co.id).execute();
    await job(me, a); await job(a, b);
    await db().updateTable("persons").set({ contact_rule: "nobody" }).where("id", "=", b.p.id).execute();
    const asked = await askIntroduction({ viaCompanyId: a.co.id, toCompanyId: b.co.id, body: "Buy our audit." }, { actor: me.actor });
    expect(asked.ok && asked.says).toContain("B gets the request without your note");
    const first = (await requestsFor(a.co.id))[0]!;
    expect(first).toMatchObject({ kind: "introduction", body: "Buy our audit." }); // A takes messages from anyone
    expect((await respondToRequest({ requestId: first.id, decision: "accept" }, { actor: a.actor })).ok).toBe(true);
    const onward = (await requestsFor(b.co.id))[0]!;
    expect(onward).toMatchObject({ kind: "introduction", state: "open", body: null }); // B is asked, but never reads the text
    const note = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", b.p.id).where("kind", "=", "request.introduction").executeTakeFirstOrThrow();
    expect(note.body).not.toContain("Buy our audit");
    // the middle party's own rule strips the note at the first step
    await db().updateTable("persons").set({ contact_rule: "nobody" }).where("id", "=", a.p.id).execute();
    await db().updateTable("persons").set({ contact_rule: "anyone" }).where("id", "=", b.p.id).execute();
    const again = await askIntroduction({ viaCompanyId: a.co.id, toCompanyId: b.co.id, body: "Second try." }, { actor: me.actor });
    expect(again.ok && again.says).toContain("Your note was left off");
    expect((await requestsFor(a.co.id)).find((r) => r.state === "open")).toMatchObject({ kind: "introduction", body: null });
  });
  it("an introduction asks over a line the asker could see: a direct job between the other two is refused as no job is (QA W3-3)", async () => {
    // @spec §The network · 5
    await fields();
    const me = await company("Asker"); const b = await company("Middle");
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", me.co.id).execute(); const f = await company("Private"); const g = await company("Open"); const x = await company("Stranger");
    await job(me, b); const bf = await job(b, f); await job(b, g);
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", bf.jobId).execute();
    const privateLink = await askIntroduction({ viaCompanyId: b.co.id, toCompanyId: f.co.id, body: "Please" }, { actor: me.actor });
    const noLink = await askIntroduction({ viaCompanyId: b.co.id, toCompanyId: x.co.id, body: "Please" }, { actor: me.actor });
    expect(privateLink).toMatchObject({ ok: false, code: "no-path" });
    expect(privateLink).toEqual(noLink);
    expect((await askIntroduction({ viaCompanyId: b.co.id, toCompanyId: g.co.id, body: "Please" }, { actor: me.actor })).ok).toBe(true);
    expect((await requestsFor(b.co.id)).map((r) => r.subject_id)).toEqual([g.co.id]);
  });

  it("the map's counter counts as dotted every line a card calls dotted, a vouched pair with an unticked job among them; a smallest job that is not a number is refused in words (W3 QA2)", async () => {
    // @spec §The network · 1, 3 (SPEC l.124-128)
    await fields();
    const me = await company("Counter me"); const v = await company("Counter V"); const w = await company("Counter W");
    await job(me, v, "100", false);
    for (const from of [v, w]) {
      shows(await offer({ toCompanyId: me.co.id, fieldId: "PR", year: 2026 }, { actor: from.actor }));
      const vid = (await db().selectFrom("vouches").select("id").where("from_company_id", "=", from.co.id).executeTakeFirstOrThrow()).id;
      await confirmVouch({ vouchId: vid }, { actor: me.actor });
    }
    as.actor = me.actor;
    const walk = (n: ReactNode, out: ReactElement[] = []): ReactElement[] => { if (Array.isArray(n)) n.forEach((c) => walk(c, out)); else if (isValidElement(n)) { out.push(n); walk((n.props as { children?: ReactNode }).children, out); } return out; };
    const map = (els: ReactElement[]) => els.find((e) => e.type === NetworkMap)!.props as { me: { dotted: number }; tools: ReactElement<{ sp: { min?: string } }> };
    expect(map(walk(await NetworkPage({ searchParams: Promise.resolve({}) }))).me.dotted).toBe(2);
    const bad = map(walk(await NetworkPage({ searchParams: Promise.resolve({ min: "abc" }) })));
    expect(bad.me.dotted).toBe(2); // the bad value narrows nothing
    const html = renderToStaticMarkup(createElement(Tools, { ...bad.tools.props, fields: [], currency: "GBP" }));
    expect(html).toContain("Smallest job must be a number");
    const min = /<input[^>]*name="min"[^>]*>/.exec(html)![0];
    for (const a of ['type="number"', 'min="0"', 'step="any"']) expect(min).toContain(a);
    expect(smallestJob("£1,000.50")).toEqual({ minor: 100050n });
    expect(smallestJob("-1")).toEqual({ why: "Smallest job must be a number" });
    expect(smallestJob(undefined)).toEqual({});
    as.actor = null;
  });
});
