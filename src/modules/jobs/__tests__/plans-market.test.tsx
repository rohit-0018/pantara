// The market by plan (Pantara-Plans.pdf p2): saved searches and their alerts, how many are viewing a job, the further filters.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { isValidElement } from "react";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { post } from "../acts/post";
import { saveSearch } from "../acts/saved";
import { look } from "../acts/look";
import { market } from "../queries";
import { cardFacts } from "../market-queries";
import { MarketFilters } from "../ui/market/MarketFilters";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ redirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
import Saved from "@/app/(member)/market/saved/page";
const words = (n: unknown): string => Array.isArray(n) ? n.map(words).join(" ") : typeof n === "string" ? n : isValidElement(n) ? Object.values(n.props as object).map(words).join(" ") : "";

async function company(plan?: "operator" | "house") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  if (plan) await db().updateTable("companies").set({ plan }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const field = () => db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
const posted = async (a: Actor, title: string) => shows(await post({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a })) as { jobId: string; code: string };
const kinds = async (personId: string) => (await db().selectFrom("notifications").select(["kind", "title", "body"]).where("person_id", "=", personId).where("kind", "like", "search.%").execute());

describe("saved searches by plan (Plans p2 \"Saved searches and alerts\")", () => {
  it("Free keeps 3 and is refused a fourth with the plan named; Operator keeps a fourth", async () => {
    const free = await company();
    for (let i = 0; i < 3; i++) expect((await saveSearch({ name: `S${i}`, params: { q: `free${i}` } }, { actor: free.actor })).says).toBe(`Saved as "S${i}". You are told once a day when something new matches.`);
    expect(await saveSearch({ name: "S3", params: { q: "free3" } }, { actor: free.actor })).toMatchObject({ ok: false, code: "too-many",
      says: "Free keeps 3 saved searches for a company, your colleagues' included, and yours has 3. Remove one, or move to Operator on Plans." });
    const op = await company("operator");
    for (let i = 0; i < 4; i++) expect((await saveSearch({ name: `S${i}`, params: { q: `op${i}` } }, { actor: op.actor })).says).toBe(`Saved as "S${i}". You are told at once when something new matches.`);
    // how the alerts come is said when a search is saved (above); the Saved page's pill counts the searches against the plan's cap
    as.actor = free.actor; expect(words(await Saved({ searchParams: Promise.resolve({}) }))).toContain("3 of 3");
    as.actor = op.actor; expect(words(await Saved({ searchParams: Promise.resolve({}) }))).toContain("4 of 20");
  });

  it("Free hears once a day in one notice for all its searches; Operator hears at once, search by search", async () => {
    await field();
    const poster = await company("house");
    const tag = `pl${Date.now().toString(36)}`;
    const free = await company(); const op = await company("operator");
    for (const who of [free, op]) for (const n of ["one", "two"]) shows(await saveSearch({ name: `${n} ${tag}`, params: { q: `${tag}${n}` } }, { actor: who.actor }));
    await new Promise((r) => setTimeout(r, 20));
    const one = await posted(poster.actor, `${tag}one first`); await posted(poster.actor, `${tag}two second`);
    await enqueue("searches.evaluate", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    expect((await kinds(op.p.id)).map((n) => n.kind)).toEqual(["search.matched", "search.matched"]);
    expect(await kinds(free.p.id)).toEqual([]); // waits for the day's notice
    await enqueue("searches.daily", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    const daily = await kinds(free.p.id);
    expect(daily).toHaveLength(1);
    expect(daily[0]).toMatchObject({ kind: "search.daily", title: "2 new jobs match your saved searches today" });
    expect(daily[0]!.body).toContain(`"one ${tag}": 1`);
    expect((await kinds(op.p.id))).toHaveLength(2); // the daily run is Free's only
    await enqueue("searches.daily", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    expect(await kinds(free.p.id)).toHaveLength(1); // told once
    expect(one.code).toMatch(/^J-/);
  });
});

describe("how many are viewing a job (Plans p2): Operator and House", () => {
  it("a Free viewer's cards carry no look counts; an Operator viewer's do", async () => {
    await field();
    const poster = await company("house");
    const job = await posted(poster.actor, `Looked at ${Date.now().toString(36)}`);
    const looker = await company(); await look({ jobId: job.jobId }, { actor: looker.actor });
    const free = await company(); const op = await company("operator");
    expect((await cardFacts([job.jobId], free.actor)).looks.get(job.jobId)).toBeUndefined();
    expect(Number((await cardFacts([job.jobId], op.actor)).looks.get(job.jobId))).toBe(1);
  });
});

describe("market filters by plan (Plans p2 \"Market filters\")", () => {
  it("Free sees the poster and terms filters explained with Operator, not as controls; Operator sees them", () => {
    const props = { sp: {}, priceCur: "GBP", fields: [], rooms: [{ id: "r1", name: "Room" }], member: true, total: 1, qs: () => "/market" };
    const free = renderToStaticMarkup(<MarketFilters {...props} more={false} />);
    expect(free).toContain("come with Operator");
    expect(free).not.toContain("Paid in"); expect(free).not.toContain("Your rooms"); expect(free).not.toContain("Pays on time");
    const op = renderToStaticMarkup(<MarketFilters {...props} more />);
    expect(op).not.toContain("come with Operator");
    for (const w of ["Paid in", "Your rooms", "Pays on time", "New posters only", "80 or more"]) expect(op).toContain(w);
  });

  it("the poster's score, pays on time and new posters filter the market", async () => {
    await field();
    const tag = `fl${Date.now().toString(36)}`;
    const old = await company("house"); const fresh = await company("house");
    await db().updateTable("companies").set({ score: 85, score_components: JSON.stringify({ paying: { points: 25, onTime: 3, posted: 3 } }), created_at: new Date(Date.now() - 90 * 86400_000) }).where("id", "=", old.co.id).execute();
    await db().updateTable("companies").set({ score: 30 }).where("id", "=", fresh.co.id).execute();
    const a = await posted(old.actor, `${tag} seasoned`); const b = await posted(fresh.actor, `${tag} newcomer`);
    const viewer = (await company("operator")).actor;
    const codes = async (extra: Parameters<typeof market>[0]) => (await market({ q: tag, ...extra }, viewer)).rows.map((r) => r.code).sort();
    expect(await codes({})).toEqual([a.code, b.code].sort());
    expect(await codes({ posterScore: 80 })).toEqual([a.code]);
    expect(await codes({ paysOnTime: true })).toEqual([a.code]);
    expect(await codes({ newPosters: true })).toEqual([b.code]);
  });
});

describe("raise alerts (Capital Tab: weekly digest on Investor, instant on Investor Pro)", () => {
  it("an Investor Pro hears of a new raise at once; an Investor in a weekly digest, told once a week", async () => {
    // @spec docs/Pantara-Capital-Tab.pdf · match alerts by investor plan
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#7c3aed", hue_room: "#ede9fe", hue_deep: "#4c1d95", position: 9 }).onConflict((oc) => oc.doNothing()).execute();
    const raiser = await company("house"); await passRaiserCheck(raiser.co.id);
    const inv = await company(), pro = await company();
    await passInvestorCheck(inv.co.id, "investor"); await passInvestorCheck(pro.co.id, "investor_pro");
    const tag = `rz${Date.now().toString(36)}`;
    for (const who of [inv, pro]) shows(await saveSearch({ name: `Raises ${tag}`, params: { field: "CP", q: tag } }, { actor: who.actor }));
    await db().updateTable("saved_searches").set({ last_run_at: new Date(Date.now() - 8 * 86_400_000) }).where("company_id", "=", inv.co.id).execute(); // a week since its last digest
    await new Promise((r) => setTimeout(r, 20));
    shows(await post({ title: `Seed round ${tag}`, description: "", fieldId: "CP", price: "2000000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Closed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: raiser.actor }));
    await enqueue("searches.evaluate", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    expect((await kinds(pro.p.id)).map((n) => n.kind)).toEqual(["search.matched"]);
    expect(await kinds(inv.p.id)).toEqual([]);
    await enqueue("searches.daily", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    expect(await kinds(inv.p.id)).toMatchObject([{ kind: "search.daily", title: "1 new raise matches your alerts this week" }]);
    await enqueue("searches.daily", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    expect(await kinds(inv.p.id)).toHaveLength(1); // the next digest is a week away
  });
});

