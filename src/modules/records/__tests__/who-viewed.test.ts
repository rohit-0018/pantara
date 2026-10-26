import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor, deviceFromRequest: async () => ({ country: "PT" }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, permanentRedirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Record from "@/app/(public)/record/[handle]/page";
import { Viewers } from "../ui/record/Viewers";
import { H } from "@/ui/proto";
import { recordFor } from "../queries";
import { toggleViewers } from "../acts/looks";
import { noteRecordView, tooManyViews, sweepViews, admitRecordView, VIEW_LIMIT } from "@/core/views";
import { updateSettings } from "@/modules/accounts/acts/settings";
import { open } from "@/modules/messages/acts/conversations";
import "@/modules/messages/events";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function member(opts: { plan?: string; name?: string; location?: string } = {}) {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().updateTable("persons").set({ name: opts.name ?? null }).where("id", "=", p.id).execute();
  await db().updateTable("companies").set({ plan: opts.plan ?? "standard", location: opts.location ?? null }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function field(companyId: string) {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("company_fields").values({ company_id: companyId, field_id: "PR", kind: "worked" }).execute();
}
const view = (at: string, by: Actor) => noteRecordView(at, "member", "PT", by);
const walk = (n: ReactNode, out: unknown[] = []): unknown[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n); walk((n.props as { children?: ReactNode }).children, out); }
  return out;
};
async function page(handle: string, actor: Actor | null) {
  as.actor = actor;
  return walk(await Record({ params: Promise.resolve({ handle }), searchParams: Promise.resolve({}) })) as { type: unknown; props: Record<string, unknown> }[];
}

describe("who viewed your record, by plan and by how each viewer shows (Plans p2 'BEING SEEN', p4 'Browsing privately')", () => {
  it("a view keeps the person, their company and their mode; Free sees the count and where from, with the plan that shows who", async () => {
    const owner = await member();
    const seen = await member({ plan: "operator", name: "Ana Viewer" });
    await view(owner.co.id, seen.actor);
    const row = await db().selectFrom("record_views").selectAll().where("company_id", "=", owner.co.id).executeTakeFirstOrThrow();
    expect([row.viewer_person_id, row.viewer_company_id, row.viewer_mode]).toEqual([seen.p.id, seen.co.id, "visible"]);
    await toggleViewers({ on: true }, { actor: owner.actor });
    const v = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect([v.n, v.countries, v.days, v.who]).toEqual([1, ["PT"], 30, null]);
    expect(v.why).toBe("Seeing who opened it comes with Operator.");
  });

  it("Operator lists the visible by name and company, the partly private by field and city, and only counts the fully private, for 30 days", async () => {
    const owner = await member({ plan: "operator" });
    await toggleViewers({ on: true }, { actor: owner.actor });
    const visible = await member({ plan: "operator", name: "Ana Viewer" });
    const partly = await member({ plan: "house", location: "Lisbon" }); await field(partly.co.id);
    const hidden = await member({ plan: "operator", name: "Zed Hidden" });
    expect((await updateSettings({ browseMode: "partly" }, { actor: partly.actor })).ok).toBe(true);
    expect((await updateSettings({ browseMode: "private" }, { actor: hidden.actor })).ok).toBe(true);
    for (const w of [visible, partly, hidden]) await view(owner.co.id, w.actor);
    const old = await member({ plan: "operator", name: "Old Viewer" });
    await view(owner.co.id, old.actor);
    await db().updateTable("record_views").set({ at: new Date(Date.now() - 40 * 86400_000) }).where("viewer_person_id", "=", old.p.id).execute();
    const v = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect(v.n).toBe(3);
    expect(v.who!.map((w) => w.line ?? `${w.name} of ${w.company?.name}`).sort()).toEqual(["A member in Protocol Engineering in Lisbon", `Ana Viewer of Company ${visible.co.handle}`]);
    expect(JSON.stringify(v.who)).not.toContain(partly.co.handle); // partly private never leaves its company in the payload
    // House reads a year back
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", owner.co.id).execute();
    const year = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect([year.n, year.days, year.who!.length]).toEqual([4, 365, 3]);
  });

  it("browsing privately is Operator and House only; while private, Operator sees only its count and House still sees who", async () => {
    const free = await member();
    const refused = await updateSettings({ browseMode: "private" }, { actor: free.actor });
    expect(refused.ok).toBe(false);
    expect(!refused.ok && refused.says).toBe("Browsing privately comes with Operator and House; Free does not include it.");
    const owner = await member({ plan: "operator" });
    await toggleViewers({ on: true }, { actor: owner.actor });
    await view(owner.co.id, (await member({ plan: "operator", name: "Ana Viewer" })).actor);
    expect((await updateSettings({ browseMode: "private" }, { actor: owner.actor })).ok).toBe(true);
    const blind = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect([blind.n, blind.who]).toEqual([1, null]);
    expect(blind.why).toBe("You browse privately, so you see only how many opened your record. House shows who, even while you browse privately.");
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", owner.co.id).execute();
    expect((await recordFor(owner.co.handle, owner.actor))!.views!.who!.map((w) => w.name)).toEqual(["Ana Viewer"]);
    // a company moved back to Free shows its people again, whatever they chose
    await db().updateTable("companies").set({ plan: "standard" }).where("id", "=", owner.co.id).execute();
    const other = await member();
    await view(other.co.id, owner.actor);
    expect((await db().selectFrom("record_views").select("viewer_mode").where("company_id", "=", other.co.id).executeTakeFirstOrThrow()).viewer_mode).toBe("visible");
  });

  it("a person is listed by their latest view: visible then fully private is counted twice and not listed", async () => {
    const owner = await member({ plan: "operator" });
    await toggleViewers({ on: true }, { actor: owner.actor });
    const turned = await member({ plan: "operator", name: "Turned Private" });
    await view(owner.co.id, turned.actor);
    await db().updateTable("record_views").set({ at: new Date(Date.now() - 86400_000) }).where("viewer_person_id", "=", turned.p.id).execute();
    expect((await updateSettings({ browseMode: "private" }, { actor: turned.actor })).ok).toBe(true);
    await view(owner.co.id, turned.actor);
    const v = (await recordFor(owner.co.handle, owner.actor))!.views!;
    expect([v.n, v.who]).toEqual([2, []]);
  });

  it("the owner's record page draws who viewed; a viewer's visit is noted with who they are", async () => {
    const owner = await member({ plan: "operator" });
    await toggleViewers({ on: true }, { actor: owner.actor });
    const seen = await member({ plan: "operator", name: "Ana Viewer" });
    await page(owner.co.handle, seen.actor);
    await vi.waitFor(async () => expect(await db().selectFrom("record_views").select("viewer_person_id").where("company_id", "=", owner.co.id).execute()).toEqual([{ viewer_person_id: seen.p.id }]));
    const hero = (await page(owner.co.handle, owner.actor)).find((e) => isValidElement(e.props.views) && (e.props.views as { type: unknown }).type === Viewers);
    expect(((hero!.props.views as { props: { v: unknown } }).props.v as { who: { name: string }[] }).who.map((w) => w.name)).toEqual(["Ana Viewer"]);
  });

  it("acting shows who you are: a fully private viewer who then writes is named by company in the message and the notice (Plans p4 Safeguards)", async () => {
    const owner = await member();
    const hidden = await member({ plan: "operator", name: "Zed Hidden" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: hidden.p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await updateSettings({ browseMode: "private" }, { actor: hidden.actor });
    await view(owner.co.id, hidden.actor);
    expect((await open({ toCompanyId: owner.co.id, body: "Saw your record; can we talk?" }, { actor: hidden.actor })).ok).toBe(true);
    const msg = await db().selectFrom("messages").select(["company_id", "person_id"]).where("body", "=", "Saw your record; can we talk?").executeTakeFirstOrThrow();
    expect([msg.company_id, msg.person_id]).toEqual([hidden.co.id, hidden.p.id]);
    const notice = await db().selectFrom("notifications").select("title").where("person_id", "=", owner.p.id).where("kind", "=", "message.received").executeTakeFirstOrThrow();
    expect(notice.title).toBe(`Company ${hidden.co.handle} wrote to you`);
  });
});

describe("views are limited, flagged and forgotten (Plans p4 Safeguards)", () => {
  it(`past ${VIEW_LIMIT} records an hour, a new one is refused with a slow-down page and operators get one fault; records already opened still open`, async () => {
    const scraper = await member({ plan: "house" });
    await updateSettings({ browseMode: "private" }, { actor: scraper.actor }); // private or not
    const victim = await member(); const opened = await member();
    const others = Array.from({ length: VIEW_LIMIT - 1 }, (_, i) => ({ id: crypto.randomUUID(), handle: `scraped-${i}-${crypto.randomUUID().slice(0, 8)}`, name: `Scraped ${i}` }));
    await db().insertInto("companies").values(others).execute();
    const seen = (ids: string[]) => db().insertInto("record_views").values(ids.map((company_id) => ({ company_id, viewer_kind: "member", viewer_person_id: scraper.p.id, viewer_mode: "private" }))).execute();
    await seen(others.map((o) => o.id));
    expect(await tooManyViews(scraper.p.id, victim.co.id)).toBe(false); // the 120th still opens
    await seen([opened.co.id]);
    expect(await tooManyViews(scraper.p.id, opened.co.id)).toBe(false);
    expect(await tooManyViews(scraper.p.id, victim.co.id)).toBe(true);
    const els = await page(victim.co.handle, scraper.actor);
    expect(els.some((e) => e.type === H && e.props.children === "Slow down")).toBe(true);
    const faults = await db().selectFrom("faults").select("message").where("person_id", "=", scraper.p.id).where("route", "=", "record.views").execute();
    expect(faults.length).toBe(1);
    expect(await db().selectFrom("record_views").select("id").where("company_id", "=", victim.co.id).execute()).toEqual([]); // a refused record is not counted
  });

  it("opens at once past the limit cannot all pass: one more is admitted and counted, the rest refused; a view that cannot be counted is refused", async () => {
    const scraper = await member();
    const others = Array.from({ length: VIEW_LIMIT - 1 }, (_, i) => ({ id: crypto.randomUUID(), handle: `burst-${i}-${crypto.randomUUID().slice(0, 8)}`, name: `Burst ${i}` }));
    await db().insertInto("companies").values(others).execute();
    await db().insertInto("record_views").values(others.map((o) => ({ company_id: o.id, viewer_kind: "member", viewer_person_id: scraper.p.id, viewer_mode: "visible" }))).execute();
    const targets = await Promise.all([member(), member(), member()]);
    const admitted = await Promise.all(targets.map((t) => admitRecordView(t.co.id, "member", "PT", scraper.actor)));
    expect(admitted.filter(Boolean).length).toBe(1);
    const counted = await db().selectFrom("record_views").select("id").where("viewer_person_id", "=", scraper.p.id).execute();
    expect(counted.length).toBe(VIEW_LIMIT);
    const fresh = await member();
    expect(await admitRecordView(crypto.randomUUID(), "member", "PT", fresh.actor)).toBe(false); // no such record: the insert fails, so the page refuses
  });

  it("the nightly sweep deletes views older than 365 days and keeps the rest", async () => {
    const owner = await member(); const seen = await member();
    await view(owner.co.id, seen.actor); await view(owner.co.id, seen.actor);
    const [a] = await db().selectFrom("record_views").select("id").where("company_id", "=", owner.co.id).orderBy("id").execute();
    await db().updateTable("record_views").set({ at: new Date(Date.now() - 366 * 86400_000) }).where("id", "=", a!.id).execute();
    await sweepViews();
    expect((await db().selectFrom("record_views").select("id").where("company_id", "=", owner.co.id).execute()).length).toBe(1);
  });
});
