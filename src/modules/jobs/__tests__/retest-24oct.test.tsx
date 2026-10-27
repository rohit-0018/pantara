// Week 2 retest, second round (2026-10-24): P9, P11 refusals land on their field; M7 several fields; M8 the cap is the company's.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { uuidv7 } from "@/core/ids";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { saveSearch } from "../acts/saved";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { CardPreview, type Live } from "../ui/post/CardPreview";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

vi.mock("next/link", () => ({ default: ({ href, children, className, ...rest }: { href: string; children: React.ReactNode; className?: string }) => <a href={href} className={className} {...rest}>{children}</a> }));
vi.mock("next/form", () => ({ default: ({ children }: { children: React.ReactNode }) => <form>{children}</form> }));
const { MarketFilters } = await import("../ui/market/MarketFilters");

async function owner() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const fields = async () => db().insertInto("fields").values([
  { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
  { id: "SC", name: "Smart Contracts", hue_solid: "#7a3fe0", hue_room: "#efe7fd", hue_deep: "#3d1d7a", position: 2 },
]).onConflict((oc) => oc.doNothing()).execute();
const body = (o: Partial<Parameters<typeof post>[0]> = {}) => ({ title: "A job worth doing", description: "", fieldId: "PR", price: "1200", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept" as const, kinds: ["fiat" as const], upfrontPct: 0 }, visibility: "public" as const, ...o });

describe("a refusal on the post form names its field (P9, P11)", () => {
  it("your own company marks the handle box; USDC-only on a GBP held job marks Paid in", async () => {
    await fields(); const me = await owner();
    expect(await post(body({ inviteCompanyId: me.co.id }), { actor: me.actor })).toMatchObject({ ok: false, code: "self", field: "inviteCompany", says: expect.stringContaining("your own company") });
    expect(await post(body({ paymentTerms: { hold: "on_accept", kinds: ["usdc"], upfrontPct: 0 } }), { actor: me.actor })).toMatchObject({ ok: false, code: "paid-in", field: "kinds" });
  });
});

describe("the card beside the form says what Post would refuse (P9, P11)", () => {
  const live: Live = { title: "A job", fieldId: "PR", typeCode: "", price: "1200", currency: "GBP", deadline: "", criteria: ["Done"], visibility: "public", hold: "on_accept", kinds: ["fiat"], upfront: "0", societyId: "" };
  const field = { id: "PR", name: "Protocol Engineering", hue: { solid: "#2f6fed", room: "#e4ecfd", deep: "#1a3f8f" } };
  it("an offer to one company is said on the card, and your own handle is not ready", () => {
    const other = renderToStaticMarkup(<CardPreview field={field} live={{ ...live, invite: "@kestrel" }} ownHandle="harbor-mint" />);
    expect(other).toContain("Offered to @kestrel only"); expect(other).toContain("Ready to post.");
    const own = renderToStaticMarkup(<CardPreview field={field} live={{ ...live, invite: "Harbor-Mint" }} ownHandle="harbor-mint" />);
    expect(own).toContain("offered to your own company"); expect(own).not.toContain("Ready to post.");
  });
  it("USDC-only on a held GBP price is not ready; paid outside Pantara it is", () => {
    expect(renderToStaticMarkup(<CardPreview field={field} live={{ ...live, kinds: ["usdc"] }} />)).toContain("A GBP price is held and paid by bank or card");
    expect(renderToStaticMarkup(<CardPreview field={field} live={{ ...live, kinds: ["usdc"], hold: "none" }} />)).toContain("Ready to post.");
  });
});

describe("the Market's field menu picks several fields (M7)", () => {
  const fs = [{ id: "PR", name: "Protocol Engineering" }, { id: "SC", name: "Smart Contracts" }, { id: "FE", name: "Front End" }];
  const qs = (extra: Record<string, string | undefined>) => `/market?${new URLSearchParams(Object.entries({ field: "PR,SC", ...extra }).filter(([, v]) => v) as [string, string][])}`;
  it("each picked field is its own pill, and each menu item adds or takes off only itself", () => {
    const html = renderToStaticMarkup(<MarketFilters sp={{ field: "PR,SC" }} priceCur="GBP" fields={fs} rooms={[]} member more total={3} qs={qs} />);
    expect(html).toContain("Fields · 2");
    expect(html).toContain(`href="/market?field=SC"`); // taking PR off leaves SC
    expect(html).toContain(`href="/market?field=PR"`); // taking SC off leaves PR
    expect(html).toContain(`href="/market?field=PR%2CSC%2CFE"`); // adding Front End
  });
  it("a search over four fields can be saved", async () => {
    await fields(); const me = await owner();
    expect((await saveSearch({ name: "Four fields", params: { field: "PR,SC,FE,DS" } }, { actor: me.actor })).ok).toBe(true);
    expect((await saveSearch({ name: "Bad", params: { field: "PR,,SC" } }, { actor: me.actor })).ok).toBe(false);
  });
});

describe("the saved-search cap is the company's, and says so (M8)", () => {
  it("searches a colleague saved count, and the refusal says it and points at Saved", async () => {
    const me = await owner(); const col = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: col.id, company_id: me.co.id, role: "manager" }).execute();
    const colleague = await actorFor(col.id, me.co.id, "manager");
    for (let i = 0; i < 2; i++) shows(await saveSearch({ name: `Colleague ${i}`, params: { q: `c${i}` } }, { actor: colleague }));
    for (let i = 0; i < 1; i++) shows(await saveSearch({ name: `Mine ${i}`, params: { q: `m${i}` } }, { actor: me.actor }));
    expect(await saveSearch({ name: "One too many", params: { q: "x" } }, { actor: me.actor })).toMatchObject({ ok: false, code: "too-many", href: "/market/saved", says: expect.stringContaining("your colleagues' included") });
  });
});

describe("a search over two fields counts and alerts like the Market reads it (M7, live retest 2026-10-24)", () => {
  it("counts what matches at once, refuses the same search twice, and a new job in either field is one alert", async () => {
    await fields(); const me = await owner(), them = await owner();
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", me.co.id).execute(); // alerts at once (Plans p2)
    const tag = `twofield${uuidv7().slice(-6)}`;
    shows(await post(body({ title: `${tag} pr`, fieldId: "PR" }), { actor: them.actor }));
    shows(await post(body({ title: `${tag} sc`, fieldId: "SC" }), { actor: them.actor }));
    const s = shows(await saveSearch({ name: "Both", params: { q: tag, field: "PR,SC" } }, { actor: me.actor }));
    const row = await db().selectFrom("saved_searches").select(["last_seen_count"]).where("id", "=", s.searchId as string).executeTakeFirstOrThrow();
    expect(row.last_seen_count).toBe(2); // not 0 until the next run
    expect(await saveSearch({ name: "Again", params: { field: "SC,PR", q: tag } }, { actor: me.actor })).toMatchObject({ ok: false, code: "duplicate", href: "/market/saved", says: expect.stringContaining('"Both"') });

    const alerts = async () => (await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).where("kind", "=", "search.matched").execute()).length;
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    expect(await alerts()).toBe(0); // jobs there when it was saved are not news
    await new Promise((r) => setTimeout(r, 20));
    shows(await post(body({ title: `${tag} sc later`, fieldId: "SC" }), { actor: them.actor }));
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    expect(await alerts()).toBe(1);
    expect((await db().selectFrom("saved_searches").select(["last_seen_count"]).where("id", "=", s.searchId as string).executeTakeFirstOrThrow()).last_seen_count).toBe(3);
  });
});
