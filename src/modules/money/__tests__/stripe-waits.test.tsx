// @spec design/08 §A payee's Stripe account; live QA 2026-12-11: what a card release waits on, said to each side and to the operator
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ usePathname: () => "/money", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
import { openSecret } from "@/core/secret";
import { manualRail, setRailForTests, type PaymentRail } from "@/core/ports/rail";
import { setPayeeAccountsForTests, type PayeeAccounts } from "@/core/ports/connect";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { cancelTogether } from "@/modules/jobs/acts/cancel";
import { MoneyRoad } from "@/modules/jobs/ui/job/parts";
import { connectStripe, payeeStripe } from "../acts/connect";
import { confirmReceipt } from "../acts/fund";
import { decideDispute } from "../acts/settle";
import { holdForJob, holdsOf, opsMoney } from "../queries";
import { moneyBoard } from "../money-queries";
import { waitingOn } from "../ui/money/waiting";
import { WherePaid } from "../ui/money/WherePaid";
import "../jobs";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const live = new Set<string>(); let refuse: string | null = null;
const accounts: PayeeAccounts = { async open(p) { return `acct_${p.companyId.slice(-6)}${p.country}`; }, async link() { return "https://stripe.test/"; }, async ready(a) { return live.has(a); } };
const stripe: PaymentRail = {
  ...manualRail, name: "stripe",
  async release(h, s) { if (!s.payeeDestinationRef) return { status: "needs_operator", says: "no account" }; if (refuse) return { status: "needs_operator", says: refuse }; return { status: "done", ref: `tr_${h.id.slice(-6)}`, direct: true }; },
  async returnPart(h) { return { status: "done", ref: `re_${h.id.slice(-6)}`, direct: true }; },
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

beforeEach(() => { live.clear(); refuse = null; setPayeeAccountsForTests(accounts); setRailForTests(stripe); });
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
});
