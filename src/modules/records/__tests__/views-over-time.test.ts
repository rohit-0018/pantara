import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }), useSearchParams: () => new URLSearchParams() }));

import Directory from "@/app/(public)/directory/page";
import Search from "@/app/(member)/search/page";
import { Viewers } from "../ui/record/Viewers";
import { recordFor, viewsByWeek } from "../queries";
import { toggleViewers } from "../acts/looks";
import { noteAppearances, noteRecordView, sweepViews } from "@/core/views";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function member(opts: { plan?: string; name?: string } = {}) {
  const p = await makePerson();
  const co = await makeCompany(p.id, opts.name ? { name: opts.name } : {});
  await db().updateTable("companies").set({ plan: opts.plan ?? "standard" }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const found = (companyId: string) => db().selectFrom("record_appearances").selectAll().where("company_id", "=", companyId).execute();
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);

describe("your views and searches over time (Plans p2 'BEING SEEN': Operator 30 days, House 365, Free not)", () => {
  it("an appearance is kept once a day per searcher, never for the searcher's own company, an operator or a visitor", async () => {
    const owner = await member(); const other = await member(); const searcher = await member();
    await noteAppearances([owner.co.id, other.co.id, searcher.co.id], searcher.actor);
    await noteAppearances([owner.co.id], searcher.actor);
    expect((await found(owner.co.id)).map((r) => r.searcher_person_id)).toEqual([searcher.p.id]);
    expect(await found(searcher.co.id)).toEqual([]);
    await noteAppearances([owner.co.id], null);
    const staff = await makePerson({ operator: true });
    await noteAppearances([owner.co.id], await actorFor(staff.id));
    expect((await found(owner.co.id)).length).toBe(1);
    // another day is another appearance
    await db().updateTable("record_appearances").set({ day: sql`current_date - 1` }).where("company_id", "=", owner.co.id).execute(); // the database's day, as the row's default is
    await noteAppearances([owner.co.id], searcher.actor);
    expect((await found(owner.co.id)).length).toBe(2);
  });

  it("the directory's first page and the search page note who they showed; a later directory page does not", async () => {
    const owner = await member({ name: "Zygomorph Appearing Works" }); const searcher = await member();
    as.actor = searcher.actor;
    await Directory({ searchParams: Promise.resolve({ q: "Zygomorph", page: "2" }) });
    await Directory({ searchParams: Promise.resolve({ q: "Zygomorph" }) });
    await vi.waitFor(async () => expect((await found(owner.co.id)).length).toBe(1));
    await db().deleteFrom("record_appearances").where("company_id", "=", owner.co.id).execute();
    await Search({ searchParams: Promise.resolve({ q: "Zygomorph" }) });
    await vi.waitFor(async () => expect((await found(owner.co.id)).map((r) => r.searcher_person_id)).toEqual([searcher.p.id]));
  });

  it("counts views and appearances by Monday week, oldest first, an empty week a zero", async () => {
    const owner = await member(); const a = await member(); const b = await member();
    await noteRecordView(owner.co.id, "member", "PT", a.actor); await noteRecordView(owner.co.id, "member", "PT", b.actor);
    await noteAppearances([owner.co.id], a.actor); await noteAppearances([owner.co.id], b.actor);
    await db().insertInto("record_appearances").values({ company_id: owner.co.id, searcher_person_id: a.p.id, day: daysAgo(14) }).execute();
    await db().insertInto("record_appearances").values({ company_id: owner.co.id, searcher_person_id: a.p.id, day: daysAgo(40) }).execute(); // outside 30 days
    const weeks = await viewsByWeek(owner.co.id, 30);
    expect(weeks.length).toBeGreaterThanOrEqual(5);
    expect(weeks.every((w) => new Date(`${w.week}T00:00:00Z`).getUTCDay() === 1)).toBe(true);
    expect(weeks.at(-1)).toMatchObject({ views: 2, searches: 2 });
    expect(weeks.reduce((t, w) => t + w.searches, 0)).toBe(3);
    expect(weeks.reduce((t, w) => t + w.views, 0)).toBe(2);
    expect(weeks.filter((w) => w.views === 0 && w.searches === 0).length).toBeGreaterThan(0);
    expect((await viewsByWeek(owner.co.id, 365)).reduce((t, w) => t + w.searches, 0)).toBe(4);
  });

  it("Operator charts 30 days and House 365; Free reads that it comes with Operator", async () => {
    const owner = await member();
    await toggleViewers({ on: true }, { actor: owner.actor });
    const free = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect([free.weeks, free.weeksWhy]).toEqual([null, "Your views and searches over time come with Operator."]);
    expect(renderToStaticMarkup(createElement(Viewers, { v: free, tz: "UTC" }))).toContain("Your views and searches over time come with Operator.");
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", owner.co.id).execute();
    const op = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect([op.weeks!.length >= 5 && op.weeks!.length <= 6, op.weeksWhy]).toEqual([true, null]);
    const html = renderToStaticMarkup(createElement(Viewers, { v: op, tz: "UTC" }));
    expect(html).toContain("over 30 days");
    expect(html).toContain("<table");
    expect(html).toContain('<div tabindex="0" role="region" aria-label="The weeks as a table" class="overflow-x-auto max-h-64 mt-1">'); // a scrolling table is reachable by keyboard (axe scrollable-region-focusable)
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", owner.co.id).execute();
    expect((await recordFor(owner.co.handle, owner.actor))!.views!.weeks!.length).toBeGreaterThanOrEqual(53);
  });

  it("the nightly sweep deletes appearances older than 365 days", async () => {
    const owner = await member(); const a = await member(); const b = await member();
    await noteAppearances([owner.co.id], a.actor);
    await db().insertInto("record_appearances").values({ company_id: owner.co.id, searcher_person_id: b.p.id, day: daysAgo(367) }).execute();
    await sweepViews();
    expect((await found(owner.co.id)).map((r) => r.searcher_person_id)).toEqual([a.p.id]);
  });
});
