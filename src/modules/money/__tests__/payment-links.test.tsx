// @spec Checklist 25 · a new business takes money from its own customers: a payment link on its own Stripe selling account, Pantara taking nothing
import { describe, it, expect, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
import { db } from "@/core/db/client";
import { setSellerAccountsForTests, type SellerAccounts } from "@/core/ports/selling";
import { openSelling, makePaymentLink, endPaymentLink, sellingReady } from "../acts/links";
import { paymentLinksOf } from "../links-queries";
import { PaymentLinks } from "../ui/PaymentLinks";
import { openings, STARTER_KIT } from "@/modules/agent/next";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setSellerAccountsForTests(undefined));

function fake() {
  const calls: string[] = []; let sells = false;
  const port: SellerAccounts = {
    async open({ companyId, key }) { calls.push(`open:${key}`); return `acct_${companyId.slice(-6)}`; },
    async onboard(account) { calls.push(`onboard:${account}`); return `https://connect.stripe.test/setup/${account}`; },
    async canSell() { return sells; },
    async link(account, p) { calls.push(`link:${account}:${p.name}:${p.amount}:${p.currency}`); return { id: `plink_${p.key.slice(-6)}`, url: `https://buy.stripe.test/${p.key.slice(-6)}` }; },
    async end(account, id) { calls.push(`end:${account}:${id}`); },
  };
  return { port, calls, sell: () => { sells = true; } };
}
async function owner() { const p = await makePerson(); const co = await makeCompany(p.id); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("payment links", () => {
  it("are made only on the company's own selling account once Stripe takes card payments, and Pantara books nothing", async () => {
    const f = fake(); setSellerAccountsForTests(f.port);
    const s = await owner();
    const link = { title: "A 60-minute consultation", amount: "4500", currency: "GBP" };
    expect(await makePaymentLink(link, { actor: s.actor })).toMatchObject({ ok: false, code: "no-account", href: "/money/links" });
    // set up: one account for two presses, then Stripe's own page
    expect((await openSelling({ country: "GB" }, { actor: s.actor })).ok).toBe(true);
    expect((await openSelling({ country: "GB" }, { actor: s.actor })).href).toMatch(/^https:\/\/connect\.stripe\.test\/setup\//);
    expect(f.calls.filter((c) => c.startsWith("open:"))).toHaveLength(1);
    expect(await sellingReady(s.co.id)).toEqual({ state: "pending", country: "GB" });
    expect(await makePaymentLink(link, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ready" });
    f.sell();
    const made = shows(await makePaymentLink(link, { actor: s.actor })) as { linkId: string; url: string };
    expect(made.url).toMatch(/^https:\/\/buy\.stripe\.test\//);
    expect(f.calls.some((c) => c.endsWith(":A 60-minute consultation:4500:GBP"))).toBe(true);
    expect(await sellingReady(s.co.id)).toMatchObject({ state: "ready" });
    expect((await paymentLinksOf(s.co.id)).map((l) => [l.title, l.amount, l.active])).toEqual([["A 60-minute consultation", 4500n, true]]);
    expect(await db().selectFrom("ledger_entries").select("id").where("company_id", "=", s.co.id).execute()).toEqual([]); // the money never passes through Pantara
    // another company cannot end it; the owner can, once
    const t = await owner();
    expect(await endPaymentLink({ linkId: made.linkId }, { actor: t.actor })).toMatchObject({ ok: false, code: "not-found" });
    shows(await endPaymentLink({ linkId: made.linkId }, { actor: s.actor }));
    expect(f.calls.filter((c) => c.startsWith("end:"))).toHaveLength(1);
    expect((await endPaymentLink({ linkId: made.linkId }, { actor: s.actor })).says).toMatch(/already takes no payments/);
    expect(await makePaymentLink({ ...link, amount: "10" }, { actor: s.actor })).toMatchObject({ ok: false });
  });

  it("only an owner manages them, and with card payments off here nothing is offered", async () => {
    setSellerAccountsForTests(fake().port);
    const s = await owner(); const m = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: m.id, company_id: s.co.id, role: "manager", created_by: s.p.id }).execute();
    expect(await openSelling({ country: "GB" }, { actor: await actorFor(m.id, s.co.id, "manager") })).toMatchObject({ ok: false });
    setSellerAccountsForTests(null);
    expect(await openSelling({ country: "GB" }, { actor: s.actor })).toMatchObject({ ok: false, code: "rail-off" });
    expect(renderToStaticMarkup(<PaymentLinks state="none" country={null} links={[]} gate={{ ok: true }} currency="GBP" off />)).toMatch(/not switched on here/);
  });

  it("the page asks for the Stripe account first, then the link; a made link shows its address and an End", () => {
    const none = renderToStaticMarkup(<PaymentLinks state="none" country={null} links={[]} gate={{ ok: true }} currency="GBP" off={false} />);
    expect(none).toContain("Set up on Stripe"); expect(none).not.toContain("Make the link");
    const ready = renderToStaticMarkup(<PaymentLinks state="ready" country="GB" links={[{ id: "1", title: "Cake box", amount: 1800n, currency: "GBP", url: "https://buy.stripe.test/x", active: true, createdAt: new Date() }]} gate={{ ok: true }} currency="GBP" off={false} />);
    expect(ready).toContain("Make the link"); expect(ready).toContain("https://buy.stripe.test/x"); expect(ready).toContain("End the link");
  });

  it("the Studio's first screen offers a new business its kit beside the check", () => {
    const o = openings({ check: true, draft: null, waiting: 0, trades: [] });
    expect(o[1]!.href).toBe(`/studio?ask=${encodeURIComponent(STARTER_KIT)}`);
    expect(STARTER_KIT).toMatch(/a brand with a logo, a one-page website I can share, a draft of my Google Business Profile, and a payment link/);
  });
});
