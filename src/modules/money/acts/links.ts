// money.openSelling / money.makePaymentLink / money.endPaymentLink — Checklist 25: a new business gets "a payment link" to take money from its
// own customers. The link is on the company's own Stripe selling account, opened by Pantara and filled in on Stripe's pages; Stripe charges
// the member its fees and the member carries its own refunds and chargebacks (user 2026-12-15). Pantara takes nothing, and nothing is booked
// on its ledger: the money never passes through it.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { env } from "@/core/env";
import { uuidv7 } from "@/core/ids";
import { encrypt, openSecret } from "@/core/secret";
import { fmt } from "@/core/money";
import { db } from "@/core/db/client";
import { sellerAccounts } from "@/core/ports/selling";
import { OpenSellingInput, PaymentLinkInput, EndPaymentLinkInput } from "../schema";

export const LINKS = "/money/links";
const OFF = "Card payments through Stripe are not switched on here.";
const here = () => env().APP_URL.replace(/\/$/, "");

/** The selling account, once Stripe takes card payments on it. One still being filled in is asked about now (the page's look), and kept as
 *  ready the first time it is. */
export async function sellingReady(companyId: string): Promise<{ state: "none" | "pending" | "ready"; country: string | null }> {
  const s = await db().selectFrom("selling_accounts").select(["rail_ref", "country", "ready_at"]).where("company_id", "=", companyId).executeTakeFirst();
  if (!s) return { state: "none", country: null };
  if (s.ready_at) return { state: "ready", country: s.country };
  const account = openSecret(s.rail_ref), port = sellerAccounts();
  if (!account || !port || !(await port.canSell(account).catch(() => false))) return { state: "pending", country: s.country };
  await db().updateTable("selling_accounts").set({ ready_at: new Date() }).where("company_id", "=", companyId).where("ready_at", "is", null).execute();
  return { state: "ready", country: s.country };
}

export const openSelling = defineAct({
  name: "money.openSelling",
  input: OpenSellingInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    const port = sellerAccounts();
    if (!port) throw new Refused(OFF, "rail-off");
    const companyId = actor.companyId!;
    await sql`select pg_advisory_xact_lock(hashtext(${`selling:${companyId}`}))`.execute(tx); // two presses open one account
    const had = await tx.selectFrom("selling_accounts").select(["rail_ref", "ready_at"]).where("company_id", "=", companyId).executeTakeFirst();
    if (had?.ready_at) return did("Stripe already takes card payments for you.", { href: LINKS });
    let account = had ? openSecret(had.rail_ref) : null;
    if (!account) {
      account = await port.open({ companyId, name: actor.companyName ?? "A Pantara company", email: actor.email, country: input.country, key: `${companyId}:${input.country}` });
      await tx.insertInto("selling_accounts").values({ company_id: companyId, rail_ref: encrypt(account), country: input.country, created_by: actor.personId }).execute();
      await emit({ name: "selling_account.opened", subjectType: "company", subjectId: companyId, data: { country: input.country } });
    }
    return did("Taking you to Stripe to finish setting up card payments.", { href: await port.onboard(account, { back: `${here()}${LINKS}?stripe=back`, again: `${here()}${LINKS}` }) });
  },
});

export const makePaymentLink = defineAct({
  name: "money.makePaymentLink",
  input: PaymentLinkInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    const port = sellerAccounts();
    if (!port) throw new Refused(OFF, "rail-off");
    const companyId = actor.companyId!;
    const s = await tx.selectFrom("selling_accounts").select(["rail_ref", "ready_at"]).where("company_id", "=", companyId).forUpdate().executeTakeFirst();
    if (!s) throw new Refused("Set up taking card payments first: a Stripe account of your own, where your customers' money goes.", "no-account", { href: LINKS });
    const account = openSecret(s.rail_ref);
    if (!account) throw new Refused("Your Stripe selling account cannot be read here; set it up again on Payment links.", "no-account", { href: LINKS });
    if (!s.ready_at) {
      if (!(await port.canSell(account))) throw new Refused("Stripe has not switched on card payments for you yet: finish the details it asks for, then make the link.", "not-ready", { href: LINKS });
      await tx.updateTable("selling_accounts").set({ ready_at: new Date() }).where("company_id", "=", companyId).execute();
    }
    const id = uuidv7();
    const made = await port.link(account, { name: input.title, amount: input.amount, currency: input.currency, key: id });
    await tx.insertInto("payment_links").values({ id, company_id: companyId, created_by: actor.personId, title: input.title, amount: input.amount, currency: input.currency, stripe_ref: made.id, url: made.url }).execute();
    await emit({ name: "payment_link.made", subjectType: "company", subjectId: companyId, data: { linkId: id, amount: input.amount.toString(), currency: input.currency } });
    return did(`Payment link for ${input.title} at ${fmt(input.amount, input.currency)}: ${made.url}. Your customers pay on Stripe and the money goes to your own Stripe account; Pantara takes nothing.`, { href: LINKS, shows: { linkId: id, url: made.url } });
  },
});

export const endPaymentLink = defineAct({
  name: "money.endPaymentLink",
  input: EndPaymentLinkInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    const port = sellerAccounts();
    if (!port) throw new Refused(OFF, "rail-off");
    const l = await tx.selectFrom("payment_links").select(["id", "stripe_ref", "title", "active"]).where("id", "=", input.linkId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!l) throw new Refused("No such payment link.", "not-found");
    if (!l.active) return did("That link already takes no payments.", { href: LINKS });
    const s = await tx.selectFrom("selling_accounts").select("rail_ref").where("company_id", "=", actor.companyId!).executeTakeFirstOrThrow();
    await port.end(openSecret(s.rail_ref)!, l.stripe_ref);
    await tx.updateTable("payment_links").set({ active: false, ended_at: new Date() }).where("id", "=", l.id).execute();
    await emit({ name: "payment_link.ended", subjectType: "company", subjectId: actor.companyId!, data: { linkId: l.id } });
    return did(`The link for ${l.title} takes no more payments.`, { href: LINKS });
  },
});
