// @spec design/08 §A payee's Stripe account; live QA 2026-12-11: what a card release waits on, said to each side and to the operator
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ usePathname: () => "/money", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { enqueue } from "@/core/jobs";
import { sql } from "kysely";
import { runOnce } from "@/core/jobs";
import { openSecret } from "@/core/secret";
import { manualRail, setRailForTests, settledElsewhere, type PaymentRail } from "@/core/ports/rail";
import { setPayeeAccountsForTests, type PayeeAccounts } from "@/core/ports/connect";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm, dispute, handBack, takeBack } from "@/modules/jobs/acts/move";
import { OVERDUE_GRACE_DAYS } from "@/modules/jobs/schema";
import { cancelJob, cancelTogether } from "@/modules/jobs/acts/cancel";
import { MoneyRoad, moneyTile } from "@/modules/jobs/ui/job/parts";
import { JobSituation } from "@/modules/jobs/ui/JobSituation";
import { paysWords, paidInOf } from "@/modules/jobs/ui/market/words";
import { fmt } from "@/core/money";
import { connectStripe, payeeStripe } from "../acts/connect";
import { confirmReceipt } from "../acts/fund";
import { decideDispute, recordRelease } from "../acts/settle";
import { holdForJob, holdsOf, opsMoney } from "../queries";
import { moneyBoard } from "../money-queries";
import { waitingOn } from "../ui/money/waiting";
import { WherePaid } from "../ui/money/WherePaid";
import { InOut } from "../ui/money/InOut";
import { HoldList } from "../ui/HoldList";
import { decisionSays } from "../ui/ops/decision";
import { storeWebhook } from "../acts/webhooks";
import { processWebhook } from "../jobs";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const live = new Set<string>(); let refuse: string | null = null; let settles: string | null | Error = null; const asked = { release: 0, refund: 0 }; let sent: Partial<Record<"release" | "returnPart" | "refund", string>> = {};
const accounts: PayeeAccounts = { async open(p) { return `acct_${p.companyId.slice(-6)}${p.country}`; }, async link() { return "https://stripe.test/"; }, async ready(a) { return live.has(a); } };
const stripe: PaymentRail = {
  ...manualRail, name: "stripe",
  async release(h, s) { asked.release++; if (!s.payeeDestinationRef) return { status: "needs_operator", says: "no account" }; if (refuse) return { status: "needs_operator", says: refuse }; return { status: "done", ref: `tr_${h.id.slice(-6)}`, direct: true }; },
  async returnPart(h) { return { status: "done", ref: `re_${h.id.slice(-6)}`, direct: true }; },
  async refund(h) { asked.refund++; return { status: "done", ref: `re_all_${h.id.slice(-6)}` }; },
  async sentRef(_h, kind) { return sent[kind] ?? null; },
  async settledIn() { if (settles instanceof Error) throw settles; return settles; },
};
async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house", ...(name ? { name } : {}) });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function held() {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(), holder = await company(), op = await actorFor((await makePerson({ operator: true })).id);
  const { jobId } = shows(await post({ title: "Write the launch copy", description: "Five pages.", fieldId: "PR", price: "10000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Five pages" }], paymentTerms: { hold: "on_post", kinds: ["fiat"] } }, { actor: poster.actor }));
  const { id: holdId } = await db().updateTable("holds").set({ rail: "stripe" }).where("job_id", "=", jobId).returning("id").executeTakeFirstOrThrow();
  expect((await confirmReceipt({ holdId, reference: `pi_${holdId.slice(-8)}` }, { actor: op })).ok).toBe(true);
  expect((await acceptNow({ jobId }, { actor: holder.actor })).ok).toBe(true);
  return { poster, holder, op, jobId, holdId };
}
const drain = async () => { for (let i = 0; i < 6; i++) await runOnce(); };
const finish = async (j: Awaited<ReturnType<typeof held>>) => { await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor }); await drain(); };

beforeEach(() => { live.clear(); refuse = null; settles = null; asked.release = 0; asked.refund = 0; sent = {}; setPayeeAccountsForTests(accounts); setRailForTests(stripe); });
afterEach(() => { setPayeeAccountsForTests(undefined); setRailForTests(null); });

describe("a card release waiting for the holder's Stripe account", () => {
  it("says it waits for the holder to set up Stripe on both sides and on /ops/money, not for an operator", async () => {
    const j = await held(); await finish(j);
    expect((await holdForJob(j.jobId))?.needs_account).toBe(true);
    const [mine] = await holdsOf(j.holder.co.id), [theirs] = await holdsOf(j.poster.co.id);
    expect(waitingOn(mine!)).toEqual({ text: "you to set up Stripe under Money → Payouts", mine: true });
    expect(waitingOn(theirs!)!.text).toContain("to set up Stripe");
    expect((await opsMoney()).releases.find((h) => h.id === j.holdId)?.needs_account).toBe(true);
    await connectStripe({ country: "GB" }, { actor: j.holder.actor });
    live.add(openSecret((await db().selectFrom("payout_destinations").select("rail_ref").where("company_id", "=", j.holder.co.id).executeTakeFirstOrThrow()).rail_ref)!);
    await payeeStripe(j.holder.co.id); // what opening Money → Payouts does
    expect((await holdForJob(j.jobId))?.needs_account).toBe(false);
  });
  it("a release Stripe refuses keeps what Stripe said on the hold for /ops/money", async () => {
    const j = await held();
    await connectStripe({ country: "GB" }, { actor: j.holder.actor });
    live.add(openSecret((await db().selectFrom("payout_destinations").select("rail_ref").where("company_id", "=", j.holder.co.id).executeTakeFirstOrThrow()).rail_ref)!);
    refuse = "The payment settled in USD, not GBP; send it by hand.";
    await finish(j);
    expect((await opsMoney()).releases.find((h) => h.id === j.holdId)?.rail_says).toBe(refuse);
  });
});

describe("the card's share going back", () => {
  it("tells the payer at once, and shows as a refund to the card, not a payout asked for", async () => {
    const j = await held(); await deliver({ jobId: j.jobId }, { actor: j.holder.actor });
    await dispute({ jobId: j.jobId, reason: "Two of the five pages are missing." }, { actor: j.poster.actor });
    expect((await decideDispute({ holdId: j.holdId, decision: "split", payeeMinor: "6000", reason: "Three of five came." }, { actor: j.op })).ok).toBe(true);
    await drain();
    const told = await db().selectFrom("notifications").select("title").where("person_id", "=", j.poster.p.id).where("kind", "=", "payout.card_refund").execute();
    expect(told).toHaveLength(1); expect(told[0]!.title).toMatch(/^£44\.80 is going back to the card that paid /);
    const html = renderToStaticMarkup(<WherePaid d={await moneyBoard(j.poster.co.id)} tz="Europe/London" canManage gates={{ remove: [], add: { ok: true }, request: { ok: true } }} stripe primary={false} />);
    expect(html).toContain("Refunds to your card");
    expect(html).toMatch(/Payouts asked for <span[^>]*>0</);
  });
  it("cancelled together, the road says the money went back and never that the holder received it", async () => {
    const j = await held();
    for (const side of [j.poster, j.holder]) expect((await cancelTogether({ jobId: j.jobId, reason: "The launch moved to next year." }, { actor: side.actor })).ok).toBe(true);
    await drain();
    const h = await holdForJob(j.jobId);
    const html = renderToStaticMarkup(<MoneyRoad hold={h} holds jobState="handed_back" poster="Poster" holder="Kestrel Audits" invoice={null} ticks={{ poster: false, holder: false }} />);
    expect(html).not.toContain("Received");
    expect(html).toContain("Returned");
  });
  it("cancelled by the buyer: one notice for the card refund, saying the fee is kept, never a second one when it settles", async () => {
    // @spec tester 2026-12-12 #3 · Take-Rate §5.9
    const j = await held(); await ready(j);
    expect((await cancelJob({ jobId: j.jobId, reason: "We no longer need it" }, { actor: j.poster.actor })).ok).toBe(true);
    await drain();
    const told = await db().selectFrom("notifications").select(["kind", "title", "body"]).where("person_id", "=", j.poster.p.id).where("kind", "in", ["payout.card_refund", "hold.cancel_settled"]).execute();
    expect(told.map((n) => n.kind)).toEqual(["payout.card_refund"]);
    expect(told[0]!.title).toMatch(/is going back to the card that paid /);
    expect(told[0]!.body).toContain("Pantara's fee on it is kept");
  });
});

// QA 2026-12-12 #29-#38: what each side reads about a card job's money, said once and the same everywhere
const tz = { timezone: "Europe/London", dateFormat: "d MMM yyyy" } as never;
const facts = { repostCode: null, disputedBy: null, disputedAt: null, invoiceNumber: null, iConfirmed: true, posterTicked: true, holderTicked: true, confirmedBy: [], endedAt: null };
const sayTo = (side: "poster" | "holder", state: string, hold: Awaited<ReturnType<typeof holdForJob>>, more: Partial<typeof facts> & { decided?: { decision: string; reason: string } } = {}) =>
  renderToStaticMarkup(<JobSituation job={{ code: "J-T", state, price: 10000n, currency: "GBP", deadline: null, poster_name: "Harbor Mint Labs", holder_name: "Kestrel Audits", viewerIsPoster: side === "poster", viewerIsHolder: side === "holder", withdrawn_reason: null, paymentTerms: { hold: "on_post" } }} hold={hold} facts={{ ...facts, ...more }} tz={tz} />);
const tile = (h: Awaited<ReturnType<typeof holdForJob>>) => moneyTile(h!, { holder: "Kestrel Audits", poster: "Harbor Mint Labs", holderIsMe: false, posterIsMe: true });
const chargeBack = (holdId: string) => storeWebhook("stripe", `evt_cb_${holdId}`, "charge.dispute.created", JSON.stringify({ id: `evt_cb_${holdId}`, type: "charge.dispute.created", data: { object: { id: `dp_${holdId.slice(-6)}`, payment_intent: `pi_${holdId.slice(-8)}`, metadata: {} } } })).then((w) => processWebhook(w.id));
const ready = async (j: Awaited<ReturnType<typeof held>>) => {
  await connectStripe({ country: "GB" }, { actor: j.holder.actor });
  live.add(openSecret((await db().selectFrom("payout_destinations").select("rail_ref").where("company_id", "=", j.holder.co.id).executeTakeFirstOrThrow()).rail_ref)!);
  await payeeStripe(j.holder.co.id);
};

describe("card money said as it is (QA 2026-12-12)", () => {
  it("#29 a job held from posting reads Prepaid only while the money was paid in, never once the bank took it back", async () => {
    const terms = { hold: "on_post" };
    expect(paysWords(terms, false, paidInOf({ state: "pending" }, true))).toBe("Not paid in yet");
    expect(paysWords(terms, false, paidInOf({ state: "held" }, true))).toBe("Prepaid, held from posting");
    const j = await held(); await chargeBack(j.holdId);
    const h = await holdForJob(j.jobId);
    expect(h?.charged_back).toBe(true);
    expect(paysWords(terms, false, paidInOf(h, true))).toBe("Not paid in yet");
    expect(paysWords(terms)).toBe("Held from posting"); // taken, read by a third company: not known, so never "Prepaid" (tester 2026-12-12 #1)
  });

  it("#38 says the release waits for the holder's Stripe account the moment both confirm, before Stripe is asked", async () => {
    const j = await held();
    await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor });
    const h = await holdForJob(j.jobId);
    expect(h?.needs_account).toBe(true);
    for (const side of ["poster", "holder"] as const) expect(sayTo(side, "confirmed", h)).not.toMatch(/on its way|Stripe is sending/);
    expect(tile(h).sub).toContain("waits for Kestrel Audits to set up Stripe");
  });

  it("#30 a card split says the card gets its share back, and nobody waits on an operator to confirm what Stripe sends", async () => {
    const said = decisionSays("split", 6000n, { held: true, total: 11200n, currency: "GBP", payee: { name: "Kestrel Audits" }, payer: { name: "Harbor Mint Labs" }, card: true, feeHeld: "1200" });
    expect(said.says).toContain("the other £44.80 goes back to the card that paid");
    expect(said.says).not.toContain("Pantara balance");
    expect(decisionSays("refund", null, { held: true, total: 11200n, currency: "GBP", payee: { name: "K" }, payer: { name: "H" }, card: true, feeHeld: "1200" }).says).not.toContain("Refunds to send");
    const j = await held(); await ready(j); await deliver({ jobId: j.jobId }, { actor: j.holder.actor });
    await dispute({ jobId: j.jobId, reason: "Two of the five pages are missing." }, { actor: j.poster.actor });
    expect((await decideDispute({ holdId: j.holdId, decision: "split", payeeMinor: "6000", reason: "Three of five came." }, { actor: j.op })).ok).toBe(true);
    expect((await opsMoney()).releases.find((x) => x.id === j.holdId)?.byStripe).toBe(true);
    const h = await holdForJob(j.jobId);
    for (const side of ["poster", "holder"] as const) {
      const html = sayTo(side, "confirmed", h, { decided: { decision: "split", reason: "Three of five came." } });
      expect(html).not.toContain("An operator confirms"); expect(html).toContain("Stripe sends");
    }
  });

  it("#35 a card refund on its way is Stripe's to return, not an operator's to send", async () => {
    const j = await held();
    expect((await handBack({ jobId: j.jobId, reason: "Cannot do it this month." }, { actor: j.holder.actor })).ok).toBe(true);
    const h = await holdForJob(j.jobId);
    expect(h?.state).toBe("refunded");
    const html = sayTo("poster", "handed_back", h);
    expect(html).toContain("Stripe is returning it"); expect(html).not.toContain("an operator sends it");
    expect(tile(h)).toEqual({ v: "Refund on its way", sub: "Stripe is returning it to the card that paid" });
    expect((await opsMoney()).refunds.find((x) => x.id === j.holdId)?.byStripe).toBe(true);
  });

  it("#31 a full card refund is listed under Refunds to your card, and card refunds never read as payouts to the bank", async () => {
    const j = await held();
    await handBack({ jobId: j.jobId, reason: "Cannot do it this month." }, { actor: j.holder.actor }); await drain();
    const d = await moneyBoard(j.poster.co.id);
    const where = renderToStaticMarkup(<WherePaid d={d} tz="Europe/London" canManage gates={{ remove: [], add: { ok: true }, request: { ok: true } }} stripe primary={false} />);
    expect(where).toMatch(/Refunds to your card <span[^>]*>1</);
    const k = await held();
    for (const side of [k.poster, k.holder]) await cancelTogether({ jobId: k.jobId, reason: "The launch moved." }, { actor: side.actor });
    await drain();
    const list = renderToStaticMarkup(<InOut d={await moneyBoard(k.poster.co.id)} tz="Europe/London" />);
    expect(list).not.toContain("to your bank"); expect(list).not.toContain("to the holder");
    expect(list).toContain("back to your card"); expect(list).toContain("fee kept on cancelling");
  });

  it("#36 cancelled together by card: the price came back and the fee was kept, never a £0 split or the whole hold returned", async () => {
    const j = await held();
    for (const side of [j.poster, j.holder]) await cancelTogether({ jobId: j.jobId, reason: "The launch moved." }, { actor: side.actor });
    await drain();
    const h = (await holdForJob(j.jobId))!;
    const fee = BigInt(h.fee_minor ?? 0);
    expect(tile(h).v).toBe("Returned, fee kept");
    expect(tile(h).sub).toContain(`${fmt(10000n, "GBP")} back to you`);
    const road = renderToStaticMarkup(<MoneyRoad hold={h} holds jobState="withdrawn" poster="Harbor Mint Labs" holder="Kestrel Audits" invoice={null} ticks={{ poster: false, holder: false }} />);
    expect(road).toContain("Returned, fee kept"); expect(road).toContain(`Fee kept ${fmt(fee, "GBP")}`);
    expect(road).toMatch(/Returned, fee kept<\/span><span[^>]*><span[^>]*>£<\/span>100</);
  });

  it("#44 cancelled by the buyer alone: reads as cancelled, the price back to the card, half the fee to the worker, the fee kept", async () => {
    const j = await held();
    expect((await cancelJob({ jobId: j.jobId, reason: "We no longer need it" }, { actor: j.poster.actor })).ok).toBe(true);
    await drain();
    const h = (await holdForJob(j.jobId))!;
    const half = BigInt(h.payee_minor ?? 0), back = fmt(10000n, "GBP");
    expect(half).toBeGreaterThan(0n); expect(h.payer_paid_back).toBe(true);
    expect(tile(h).v).toBe("Cancelled by you");
    expect(tile(h).sub).toBe(`${back} back to the card that paid; ${fmt(half, "GBP")} to Kestrel Audits (waits for Kestrel Audits to set up Stripe); Pantara's ${fmt(BigInt(h.fee_minor ?? 0), "GBP")} fee kept`);
    expect(moneyTile(h, { holder: "Kestrel Audits", poster: "Harbor Mint Labs", holderIsMe: true, posterIsMe: false }).v).toBe("Cancelled by Harbor Mint Labs");
    const road = (x: typeof h) => renderToStaticMarkup(<MoneyRoad hold={x} holds jobState="withdrawn" poster="Harbor Mint Labs" holder="Kestrel Audits" invoice={null} ticks={{ poster: false, holder: false }} />);
    const before = road(h);
    expect(before).toContain("Cancelled by Harbor Mint Labs"); expect(before).not.toContain("Split");
    const board = await moneyBoard(j.poster.co.id);
    const mine = [...new Map(Object.values(board).filter(Array.isArray).flat().filter((x) => (x as { code?: string })?.code === h.code).map((x) => [(x as { id: string }).id, x])).values()];
    expect(mine.length).toBeGreaterThan(0);
    const list = renderToStaticMarkup(<HoldList id="t" title="T" rows={mine as never} tz="UTC" empty={{ say: "" }} tone={{ solid: "", deep: "" }} />);
    expect(list).toContain("Cancelled by the poster"); expect(list).not.toMatch(/Both ticked|Split/);
    expect(list).toMatch(/Cancelled · .*half the fee, to Kestrel|cancelled: /);
    expect(before).toContain(`Back to the card that paid · ${back}`); expect(before).toContain(`Half the fee to Kestrel Audits · ${fmt(half, "GBP")}`); expect(before).toContain("Waits for Kestrel Audits to set up Stripe");
    await ready(j); await drain();
    const done = (await holdForJob(j.jobId))!;
    const after = road(done);
    expect(after).toContain("Cancelled by Harbor Mint Labs"); expect(after).not.toMatch(/Released|Decided|Split|Waits for/);
    expect(after).toMatch(new RegExp(`bg-verified-room[^"]*"[^>]*>Half the fee to Kestrel Audits · ${fmt(half, "GBP").replace(/[.$]/g, "\\$&")}<`));
    expect(tile(done).sub).toBe(`${back} back to the card that paid; ${fmt(half, "GBP")} to Kestrel Audits; Pantara's ${fmt(BigInt(done.fee_minor ?? 0), "GBP")} fee kept`);
    expect(moneyTile({ ...done, rail: "manual", rail_release_ref: null, payer_paid_back: false, needs_account: false }, { holder: "Kestrel Audits", poster: "Harbor Mint Labs", holderIsMe: false, posterIsMe: true }).sub)
      .toBe(`${back} back to your balance; ${fmt(half, "GBP")} to Kestrel Audits (an operator confirms it); Pantara's ${fmt(BigInt(done.fee_minor ?? 0), "GBP")} fee kept`);
  });
  it("#37 a released card job charged back tells both sides, never that there is nothing more to do", async () => {
    const j = await held(); await ready(j); await finish(j);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("paid");
    await chargeBack(j.holdId);
    const h = await holdForJob(j.jobId);
    for (const side of ["poster", "holder"] as const) { const html = sayTo(side, "paid", h); expect(html).toContain("chargeback"); expect(html).not.toContain("Nothing more to do"); }
    expect(sayTo("holder", "paid", h)).toContain("comes out of your Pantara balance");
    expect(tile(h).v).toBe("Charged back");
  });
});

// @spec design/08 §Stripe; QA 2026-12-12 #30: a card payment's settled currency is read once it is held, not when Stripe is asked to send it
describe("a card payment that settled in another currency", () => {
  const paid = async (holdId: string, kind = "checkout.session.completed", status: string | null = "paid") => {
    const amount = Number((await db().selectFrom("holds").select("amount").where("id", "=", holdId).executeTakeFirstOrThrow()).amount), id = `evt_${kind}_${status}_${holdId}`;
    return storeWebhook("stripe", id, kind, JSON.stringify({ id, type: kind, data: { object: { id: kind === "checkout.session.completed" ? `cs_${holdId.slice(-6)}` : `pi_${holdId.slice(-8)}`, ...(status ? { payment_status: status } : {}),
      payment_intent: `pi_${holdId.slice(-8)}`, amount_total: amount, amount_received: amount, currency: "gbp", metadata: { hold_id: holdId } } } }));
  };
  async function byCard() {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), holder = await company(), op = await actorFor((await makePerson({ operator: true })).id);
    const { jobId } = shows(await post({ title: "Write the launch copy", description: "Five pages.", fieldId: "PR", price: "10000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Five pages" }], paymentTerms: { hold: "on_post", kinds: ["fiat"] } }, { actor: poster.actor }));
    const { id: holdId } = await db().updateTable("holds").set({ rail: "stripe" }).where("job_id", "=", jobId).returning("id").executeTakeFirstOrThrow();
    return { poster, holder, op, jobId, holdId };
  }
  const bothConfirm = async (j: Awaited<ReturnType<typeof byCard>>) => {
    expect((await acceptNow({ jobId: j.jobId }, { actor: j.holder.actor })).ok).toBe(true);
    await ready(j);
    await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor });
  };

  it("reads as waiting for an operator the moment both confirm, before any release job asks Stripe", async () => {
    settles = "USD";
    const j = await byCard();
    await processWebhook((await paid(j.holdId)).id);
    await drain(); // the read after payment; nothing is released yet
    expect((await holdForJob(j.jobId))?.state).toBe("held");
    await bothConfirm(j);
    const h = await holdForJob(j.jobId);
    expect(h?.state).toBe("released"); expect(h?.rail_release_ref).toBeNull();
    expect(tile(h).sub).toContain("an operator confirms it"); expect(tile(h).sub).not.toContain("Stripe is sending it");
    for (const side of ["poster", "holder"] as const) expect(sayTo(side, "confirmed", h)).not.toMatch(/on its way|Stripe sends/);
    for (const side of ["poster", "holder"] as const) expect(sayTo(side, "confirmed", h)).toContain("The card payment settled in USD, not GBP, so Stripe cannot send it on.");
    expect(tile(h).sub).toContain("the card payment settled in USD, not GBP, so Stripe cannot send it on; an operator confirms it");
    const road = renderToStaticMarkup(<MoneyRoad hold={h!} holds jobState="confirmed" poster="Poster" holder="Kestrel Audits" invoice={null} ticks={{ poster: true, holder: true }} />);
    expect(road).toContain("The card payment settled in USD, not GBP, so Stripe cannot send it on");
    const cancelled = renderToStaticMarkup(<MoneyRoad hold={{ ...h!, state: "split", job_state: "withdrawn", payee_minor: 600n, fee_minor: 600n }} holds jobState="withdrawn" poster="Poster" holder="Kestrel Audits" invoice={null} ticks={{ poster: false, holder: false }} />);
    expect(cancelled).toContain("Half the fee to Kestrel Audits"); expect(cancelled).toContain("The card payment settled in USD, not GBP, so Stripe cannot send it on");
    const row = (await holdsOf(j.poster.co.id)).find((x) => x.id === j.holdId)!;
    const list = renderToStaticMarkup(<HoldList id="t" title="T" rows={[row]} tz="UTC" empty={{ say: "" }} tone={{ solid: "", deep: "" }} />);
    expect(list).toContain("The card payment settled in USD, not GBP, so Stripe cannot send it on.");
    expect(sayTo("holder", "paid", h, { decided: { decision: "release", reason: "Delivered as asked" } })).toContain("The card payment settled in USD, not GBP, so Stripe cannot send it on. An operator confirms it");
    const queued = (await opsMoney()).releases.find((x) => x.id === j.holdId);
    expect(queued?.byStripe).toBe(false); expect(queued?.rail_says).toBe(settledElsewhere("USD", "GBP"));
  });

  it("the parties' reason reads Stripe's own sentence, and nothing else (PAY-42)", async () => {
    const { settledNote } = await import("@/core/money");
    expect(settledNote(settledElsewhere("GBP", "EUR"))).toBe("The card payment settled in GBP, not EUR, so Stripe cannot send it on");
    expect(settledNote("Stripe has not confirmed it within the hour.")).toBeNull();
    expect(settledNote(null)).toBeNull();
  });

  it("left for an operator, Stripe is never asked again: not by the release job, not by the hourly reconcile", async () => {
    settles = "USD";
    const j = await byCard();
    await processWebhook((await paid(j.holdId)).id); await drain();
    await bothConfirm(j); await drain();
    expect(asked.release).toBe(0);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * 3600_000 });
    try { await enqueue("rails.reconcile"); await drain(); } finally { vi.useRealTimers(); }
    expect(asked.release).toBe(0);
    expect((await holdForJob(j.jobId))?.rail_release_ref).toBeNull();
    expect((await opsMoney()).releases.find((x) => x.id === j.holdId)?.byStripe).toBe(false);
  });

  it("a refund of that payment is still Stripe's to return: the currency note is the release's, never shown as a refund to send by hand", async () => {
    settles = "USD";
    const j = await byCard();
    await processWebhook((await paid(j.holdId)).id); await drain();
    expect((await acceptNow({ jobId: j.jobId }, { actor: j.holder.actor })).ok).toBe(true);
    expect((await handBack({ jobId: j.jobId, reason: "Cannot do it this month." }, { actor: j.holder.actor })).ok).toBe(true);
    const h = await holdForJob(j.jobId);
    expect(h?.state).toBe("refunded"); expect(h?.rail_says).toBeNull();
    expect(sayTo("poster", "handed_back", h)).toContain("Stripe is returning it");
    expect((await opsMoney()).refunds.find((x) => x.id === j.holdId)?.byStripe).toBe(true);
  });

  it("a settlement Stripe does not know yet keeps today's words: Stripe sends it", async () => {
    const j = await byCard();
    await processWebhook((await paid(j.holdId)).id); await drain();
    await bothConfirm(j);
    const h = await holdForJob(j.jobId);
    expect(tile(h).sub).toContain("Stripe is sending it");
    expect((await opsMoney()).releases.find((x) => x.id === j.holdId)?.byStripe).toBe(true);
  });

  it("a read that fails never undoes the payment: it is held, and the read is retried by the queue", async () => {
    settles = new Error("stripe 503");
    const j = await byCard();
    await processWebhook((await paid(j.holdId)).id); await drain();
    expect((await holdForJob(j.jobId))?.state).toBe("held");
    const row = await db().selectFrom("jobs_queue").select(["attempts", "done_at"]).where("kind", "=", "money.readSettlement").where(sql<boolean>`payload->>'holdId' = ${j.holdId}`).executeTakeFirstOrThrow();
    expect(row.done_at).toBeNull(); expect(row.attempts).toBeGreaterThan(0);
  });

  it("a checkout completed but not paid (a delayed method) is never held; its payment_intent.succeeded holds it", async () => {
    const j = await byCard();
    const w = await paid(j.holdId, "checkout.session.completed", "unpaid");
    await processWebhook(w.id);
    expect((await holdForJob(j.jobId))?.state).toBe("pending");
    expect((await db().selectFrom("rail_webhooks").select("processed_at").where("id", "=", w.id).executeTakeFirstOrThrow()).processed_at).not.toBeNull();
    await processWebhook((await paid(j.holdId, "payment_intent.succeeded", null)).id);
    expect((await holdForJob(j.jobId))?.state).toBe("held");
  });
});

// @spec design/08 §Stripe; QA 2026-12-12 #30: a Stripe send unconfirmed past the hour reads as an operator's on the job page as on /ops/money
describe("a card release Stripe has not confirmed within the hour", () => {
  it("reads as waiting for an operator on the job page and in the operator's queue alike", async () => {
    const j = await held(); await ready(j);
    await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor });
    expect(tile(await holdForJob(j.jobId)).sub).toContain("Stripe is sending it");
    const later = Date.now() + 2 * 3600_000;
    vi.spyOn(Date, "now").mockReturnValue(later);
    try {
      const h = await holdForJob(j.jobId);
      expect(tile(h).sub).toContain("an operator confirms it");
      for (const side of ["poster", "holder"] as const) expect(sayTo(side, "confirmed", h)).not.toMatch(/on its way|Stripe sends/);
      expect((await opsMoney()).releases.find((x) => x.id === j.holdId)?.byStripe).toBe(false);
    } finally { vi.restoreAllMocks(); }
  });
});

// @spec design/08 §Stripe; QA 2026-12-12 #30: a hold that reads as the operator's is never sent by Stripe as well
describe("once a card hold is the operator's, automation never asks Stripe for it", () => {
  const later = () => vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * 3600_000 });
  afterEach(() => { vi.useRealTimers(); });

  it("a release unsent past the hour is not sent by Stripe when its job finally runs", async () => {
    const j = await held(); await ready(j);
    await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor });
    later(); await drain();
    expect(asked.release).toBe(0);
    expect((await holdForJob(j.jobId))?.rail_release_ref).toBeNull();
  });

  it("a release that waited hours for the payee's Stripe account still goes out by Stripe, once, when the account is ready", async () => {
    const j = await held(); await finish(j);
    expect((await holdForJob(j.jobId))?.needs_account).toBe(true);
    later();
    expect((await opsMoney()).releases.find((x) => x.id === j.holdId)?.byStripe).toBe(true);
    await ready(j); await drain();
    expect(asked.release).toBe(1);
    expect((await holdForJob(j.jobId))?.rail_release_ref).toMatch(/^tr_/);
  });

  it("a card refund Stripe refused is not asked of Stripe again", async () => {
    const j = await held();
    expect((await handBack({ jobId: j.jobId, reason: "Cannot do it this month." }, { actor: j.holder.actor })).ok).toBe(true);
    await tx((t) => emitEvent(t, null, { name: "hold.needs_operator", subjectType: "hold", subjectId: j.holdId, data: { says: "Stripe refused it: Charge has been charged back." } }));
    await drain();
    expect(asked.refund).toBe(0);
    const h = await holdForJob(j.jobId);
    expect(h?.rail_release_ref).toBeNull(); expect(sayTo("poster", "handed_back", h)).toContain("an operator sends it");
    expect((await opsMoney()).refunds.find((x) => x.id === j.holdId)?.byStripe).toBe(false);
  });
});

// @spec design/08 §Stripe; QA 2026-12-12 money audit: what Stripe already sent is recorded, never paid again by hand or by a retry
describe("what Stripe already sent, on a hold that is the operator's", () => {
  const later = () => vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * 3600_000 });
  afterEach(() => { vi.useRealTimers(); });
  const released = async () => { const j = await held(); await ready(j); await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor }); return j; };

  it("a transfer Stripe made before the job lost track is found past the hour and recorded, with no second transfer", async () => {
    const j = await released();
    sent.release = "tr_found"; later(); await drain();
    expect(asked.release).toBe(0);
    expect((await holdForJob(j.jobId))?.rail_release_ref).toBe("tr_found");
    expect(await db().selectFrom("payouts").select("rail_ref").where("hold_id", "=", j.holdId).execute()).toEqual([{ rail_ref: "tr_found" }]);
  });

  it("once past the hour it stays the operator's, even when the payee verifies another account", async () => {
    const j = await released();
    later(); await drain();
    const acct = await db().selectFrom("payout_destinations").select(["rail_ref", "currency", "label", "masked"]).where("company_id", "=", j.holder.co.id).executeTakeFirstOrThrow();
    await db().insertInto("payout_destinations").values({ id: crypto.randomUUID(), company_id: j.holder.co.id, rail: "stripe", ...acct, verified_at: new Date() }).execute();
    await enqueue("money.release", { holdId: j.holdId }); await drain();
    expect(asked.release).toBe(0);
    expect((await opsMoney()).releases.find((x) => x.id === j.holdId)?.byStripe).toBe(false);
  });

  it("a hand record is refused while Stripe is still sending it", async () => {
    const j = await released();
    expect(await recordRelease({ holdId: j.holdId, reference: "BANK-1" }, { actor: j.op })).toMatchObject({ ok: false, code: "stripe-sends" });
  });

  it("a hand record of what Stripe already sent keeps Stripe's reference and says so", async () => {
    const j = await released();
    later(); sent.release = "tr_late";
    const out = await recordRelease({ holdId: j.holdId, reference: "BANK-1" }, { actor: j.op });
    expect(out).toMatchObject({ ok: true }); expect(out.ok && out.says).toContain("Stripe already sent it");
    expect((await holdForJob(j.jobId))?.rail_release_ref).toBe("tr_late");
  });

  it("a hand record is refused when Stripe already sent it but the payee has no live account to book it to", async () => {
    const j = await released();
    later(); sent.release = "tr_gone";
    await db().updateTable("payout_destinations").set({ removed_at: new Date() }).where("company_id", "=", j.holder.co.id).execute();
    expect(await recordRelease({ holdId: j.holdId, reference: "BANK-1" }, { actor: j.op })).toMatchObject({ ok: false, code: "stripe-sent" });
    expect((await holdForJob(j.jobId))?.rail_release_ref).toBeNull();
  });

  it("a hand record waits while a release job is mid-call to Stripe, and goes through once it is not", async () => {
    const j = await released();
    later();
    const busy = await db().updateTable("jobs_queue").set({ locked_at: sql<Date>`now()`, locked_by: "w-test" }).where("kind", "=", "money.release").where(sql<boolean>`payload->>'holdId' = ${j.holdId}`).returning("id").executeTakeFirstOrThrow();
    expect(await recordRelease({ holdId: j.holdId, reference: "BANK-1" }, { actor: j.op })).toMatchObject({ ok: false, code: "stripe-busy" });
    await db().updateTable("jobs_queue").set({ locked_at: null, locked_by: null, done_at: sql<Date>`now()` }).where("id", "=", busy.id).execute();
    expect(await recordRelease({ holdId: j.holdId, reference: "BANK-1" }, { actor: j.op })).toMatchObject({ ok: true });
    expect((await holdForJob(j.jobId))?.rail_release_ref).toBe("BANK-1");
  });

  it("what Stripe already sent is booked to the payee's live account, never a removed one", async () => {
    const j = await released();
    const live = await db().selectFrom("payout_destinations").select(["id", "rail_ref", "currency", "label", "masked"]).where("company_id", "=", j.holder.co.id).executeTakeFirstOrThrow();
    await db().insertInto("payout_destinations").values({ id: crypto.randomUUID(), company_id: j.holder.co.id, rail: "stripe", rail_ref: live.rail_ref, currency: live.currency, label: live.label, masked: live.masked, verified_at: new Date(Date.now() + 60_000), removed_at: new Date(Date.now() + 60_000) }).execute();
    sent.release = "tr_dest"; later(); await drain();
    expect(await db().selectFrom("payouts").select("destination_id").where("hold_id", "=", j.holdId).execute()).toEqual([{ destination_id: live.id }]);
  });

  it("the Money board says what the job page says, before and after the hour", async () => {
    const j = await released();
    const row = async () => (await holdsOf(j.poster.co.id)).find((h) => h.id === j.holdId)!;
    expect(waitingOn(await row())?.text).toBe("Stripe to send it"); expect(tile(await holdForJob(j.jobId)).sub).toContain("Stripe is sending it");
    later();
    expect(waitingOn(await row())?.text).toBe("an operator to confirm the release"); expect(tile(await holdForJob(j.jobId)).sub).toContain("an operator confirms it");
  });

  it("taking a card job back says Stripe returns the money", async () => {
    const j = await held();
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - (OVERDUE_GRACE_DAYS + 1) * 86_400_000) }).where("id", "=", j.jobId).execute();
    const out = await takeBack({ jobId: j.jobId, reason: "Nothing arrived after a week" }, { actor: j.poster.actor });
    expect(out.ok && out.says).toContain("Stripe returns it"); expect(out.ok && out.says).not.toContain("an operator sends it");
  });
});
