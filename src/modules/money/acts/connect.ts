// money.connectStripe / money.checkStripe — a company sets up the Stripe account its released money is sent to (design/08 §A payee's Stripe
// account). Only an account Pantara opened for the company is ever paid: an account id cannot be typed in.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { env } from "@/core/env";
import { uuidv7 } from "@/core/ids";
import { encrypt, openSecret } from "@/core/secret";
import { enqueue } from "@/core/jobs";
import { emitEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { fmt } from "@/core/money";
import { db, tx as inTx, type Tx } from "@/core/db/client";
import { payeeAccounts } from "@/core/ports/connect";
import type { PaymentRail } from "@/core/ports/rail";
import { railHold } from "./fund";
import { CONNECT_COUNTRIES } from "@/core/connect-countries";
import { ConnectStripeInput, NothingInput } from "../schema";
import { book, ACCOUNT } from "./ledger";

const PAYOUTS = "/money?tab=payouts#payouts";
const OFF = "Card payments through Stripe are not switched on here.";
export const stripeLabel = (country: string) => `Stripe, ${CONNECT_COUNTRIES[country] ?? country}`;

/** The account can be paid: noted once, and every release that was waiting for it is asked for again. */
export async function stripeReady(t: Tx, dest: { id: string; company_id: string }) {
  const now = await t.updateTable("payout_destinations").set({ verified_at: new Date() }).where("id", "=", dest.id).where("verified_at", "is", null).where("removed_at", "is", null).returning("id").executeTakeFirst();
  if (!now) return;
  await emitEvent(t, null, { name: "payout_destination.ready", subjectType: "company", subjectId: dest.company_id, data: { destinationId: dest.id, rail: "stripe" } });
  const waiting = await t.selectFrom("holds").select("id").where("payee_company_id", "=", dest.company_id).where("rail", "=", "stripe").where("state", "in", ["released", "split"]).where("rail_release_ref", "is", null).execute();
  for (const h of waiting) await enqueue("money.release", { holdId: h.id }, { tx: t });
}

const lastLook = new Map<string, number>();
/** The Money page's look at an unverified Stripe account, at most once a minute per company (QA 2026-12-11). */
export const payeeStripeOnView = (companyId: string) => { const now = Date.now(); if (now - (lastLook.get(companyId) ?? 0) < 60_000) return Promise.resolve(null); lastLook.set(companyId, now); return payeeStripe(companyId); };
/** The payee's Stripe account, once it can be paid. One still being filled in is asked about now: nobody has to press anything. */
export async function payeeStripe(companyId: string) {
  const d = await db().selectFrom("payout_destinations").select(["id", "company_id", "rail_ref", "verified_at"]).where("company_id", "=", companyId).where("rail", "=", "stripe").where("removed_at", "is", null).orderBy("created_at", "desc").executeTakeFirst();
  if (!d || d.verified_at) return d ?? null;
  const account = openSecret(d.rail_ref), port = payeeAccounts();
  if (!account || !port || !(await port.ready(account))) return null;
  await inTx((t) => stripeReady(t, d));
  return d;
}

/** Stripe sent it straight to the company (its own account, or the card that paid): the share the release credited to its balance is a payout
 *  already settled, so no balance shows money a second payout could send again. Once per hold and company. */
export async function paidByStripe(t: Tx, holdId: string, p: { companyId: string; amount: bigint; ref: string; destinationId: string | null; label: string }) {
  if (p.amount <= 0n) return;
  const h = await t.selectFrom("holds").select(["id", "job_id", "currency", "rail_ref", "fee_minor"]).where("id", "=", holdId).executeTakeFirstOrThrow();
  await sql`select pg_advisory_xact_lock(hashtext(${p.companyId}))`.execute(t); // every debit of a company account takes its payout lock (24 L-20)
  if (await t.selectFrom("payouts").select("id").where("hold_id", "=", h.id).where("company_id", "=", p.companyId).executeTakeFirst()) return;
  let destinationId = p.destinationId;
  if (!destinationId) { // the card: kept for the payout's line only, never offered as a place to pay out to
    destinationId = uuidv7();
    await t.insertInto("payout_destinations").values({ id: destinationId, company_id: p.companyId, rail: "stripe", label: p.label, masked: "card", rail_ref: encrypt(h.rail_ref ?? ""), currency: h.currency, removed_at: new Date() }).execute();
  }
  const id = uuidv7();
  await t.insertInto("payouts").values({ id, company_id: p.companyId, hold_id: h.id, amount: p.amount, currency: h.currency, rail: "stripe", destination_id: destinationId, state: "settled", rail_ref: p.ref }).execute();
  await book(t, `payout:${id}`, h.currency, [
    { account: ACCOUNT.company(p.companyId), companyId: p.companyId, amount: -p.amount, kind: "payout" },
    { account: ACCOUNT.external("stripe"), amount: p.amount, kind: "payout" },
  ], { holdId: h.id, jobId: h.job_id });
  const ev = await emitEvent(t, null, { name: "payout.settled", subjectType: "company", subjectId: p.companyId, data: { payoutId: id, holdId: h.id, reference: p.ref, stripe: true } });
  if (!p.destinationId) { // the payer's share goes back now, before the rest of the hold settles (QA 2026-12-11)
    const job = await t.selectFrom("jobs").select(["code", "state"]).where("id", "=", h.job_id).executeTakeFirstOrThrow();
    // the one notice for this money: a cancellation's settling says nothing more to the payer (finaliseRelease; tester 2026-12-12 #3)
    const kept = job.state === "withdrawn" && BigInt(h.fee_minor ?? 0) > 0n ? " Pantara's fee on it is kept: the introduction was made (Take-Rate §5.9)." : "";
    await notifyCompany(t, p.companyId, { category: "money", kind: "payout.card_refund", title: `${fmt(p.amount, h.currency)} is going back to the card that paid ${job.code}`, body: `Your card provider shows it within a few working days.${kept}`, href: `/jobs/${job.code}`, eventId: ev.id });
  }
}

type SentHold = { id: string; code: string; state: string; amount: string | bigint; currency: string; payee_minor: string | bigint | null; fee_minor: string | bigint | null; payer_company_id: string; payee_company_id: string | null; rail_ref: string | null };
export type Sent = { refund?: string | null; release?: string | null; back?: string | null };
const shares = (h: SentHold) => { const payee = BigInt(h.payee_minor ?? 0); return { payee, back: h.state === "split" ? BigInt(h.amount) - payee - BigInt(h.fee_minor ?? 0) : 0n }; };
/** Read only, outside any lock: what Stripe already sent for each share (QA 2026-12-12 #30). */
export async function lookSent(h: SentHold, port: PaymentRail): Promise<Sent> {
  if (!port.sentRef) return {};
  const rh = railHold(h, h.code), { payee, back } = shares(h);
  if (h.state === "refunded") return { refund: await port.sentRef(rh, "refund") };
  return { release: payee > 0n ? await port.sentRef(rh, "release") : null, back: back > 0n ? await port.sentRef(rh, "returnPart") : null };
}
/** Under the caller's lock: each share Stripe sent becomes its payout; Stripe's reference once all are. */
export async function recordSent(t: Tx, h: SentHold, found: Sent): Promise<string | null> {
  if (h.state === "refunded") return found.refund ?? null;
  const { payee, back } = shares(h);
  if (found.back) await paidByStripe(t, h.id, { companyId: h.payer_company_id, amount: back, ref: found.back, destinationId: null, label: `The card that paid ${h.code}` });
  if (found.release && h.payee_company_id) {
    const dest = await t.selectFrom("payout_destinations").select("id").where("company_id", "=", h.payee_company_id).where("rail", "=", "stripe").where("verified_at", "is not", null).where("removed_at", "is", null).orderBy("verified_at", "desc").executeTakeFirst();
    if (dest) await paidByStripe(t, h.id, { companyId: h.payee_company_id, amount: payee, ref: found.release, destinationId: dest.id, label: "Stripe" });
  }
  const paid = await t.selectFrom("payouts").select(["company_id", "rail_ref"]).where("hold_id", "=", h.id).execute();
  const done = (amount: bigint, company: string | null) => amount === 0n || paid.some((p) => p.company_id === company);
  return done(payee, h.payee_company_id) && done(back, h.payer_company_id) ? found.release ?? found.back ?? null : null;
}

export const connectStripe = defineAct({
  name: "money.connectStripe",
  input: ConnectStripeInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    const port = payeeAccounts();
    if (!port) throw new Refused(OFF, "rail-off");
    const companyId = actor.companyId!;
    await sql`select pg_advisory_xact_lock(hashtext(${`connect:${companyId}`}))`.execute(tx); // two presses open one account
    const all = await tx.selectFrom("payout_destinations").selectAll().where("company_id", "=", companyId).where("rail", "=", "stripe").where("masked", "<>", "card").orderBy("created_at", "desc").execute();
    const live = all.find((d) => !d.removed_at);
    if (live?.verified_at) return did("Stripe already pays this company.", { href: PAYOUTS });
    const label = stripeLabel(input.country);
    let account = live && live.label === label ? openSecret(live.rail_ref) : null;
    if (!account) {
      account = await port.open({ companyId, name: actor.companyName ?? "A Pantara company", email: actor.email, country: input.country, attempt: all.length });
      if (live) await tx.updateTable("payout_destinations").set({ removed_at: new Date() }).where("id", "=", live.id).execute(); // another country: Stripe fixes it when the account opens
      const id = uuidv7();
      await tx.insertInto("payout_destinations").values({ id, company_id: companyId, rail: "stripe", label, masked: `…${account.slice(-4)}`, rail_ref: encrypt(account), currency: "GBP" }).execute();
      await emit({ name: "payout_destination.added", subjectType: "company", subjectId: companyId, data: { destinationId: id, rail: "stripe", country: input.country } });
    }
    const here = env().APP_URL.replace(/\/$/, "");
    return did("Taking you to Stripe.", { href: await port.link(account, { back: `${here}/api/stripe/return`, again: `${here}/money?tab=payouts` }) });
  },
});

export const checkStripe = defineAct({
  name: "money.checkStripe",
  input: NothingInput,
  requires: "company",
  async run({ actor, tx }) {
    may(actor, "company.money", null);
    const port = payeeAccounts();
    if (!port) throw new Refused(OFF, "rail-off");
    const d = await tx.selectFrom("payout_destinations").selectAll().where("company_id", "=", actor.companyId!).where("rail", "=", "stripe").where("removed_at", "is", null).orderBy("created_at", "desc").executeTakeFirst();
    if (!d) throw new Refused("No Stripe account is set up yet.", "not-found");
    if (d.verified_at) return did("Stripe pays this company.", { href: PAYOUTS });
    const account = openSecret(d.rail_ref);
    if (!account || !(await port.ready(account))) return did("Stripe has more to check before it can pay you.", { href: PAYOUTS });
    await stripeReady(tx, d);
    return did("Done. Stripe pays you when a job is released.", { href: PAYOUTS });
  },
});
