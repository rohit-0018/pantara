import { sql } from "kysely";
import { db, type Tx } from "@/core/db/client";
import { openSecret } from "@/core/secret";
import { releasePendingSql, isReleasePending } from "./release-rule";
import { faceSql } from "@/core/faces";
import { payeeAccounts } from "@/core/ports/connect";

/** What ops reads when a stored destination will not open (the key changed): never the ciphertext as if it were an account (26 Q-18). */
export const UNOPENED = "(cannot be read: stored under another app key; ask the company to add it again)";

const holdRow = (q: Tx | ReturnType<typeof db> = db()) => q.selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").innerJoin("companies as payer", "payer.id", "h.payer_company_id").leftJoin("companies as payee", "payee.id", "h.payee_company_id")
  .select(["h.id", "h.job_id", "h.state", "h.amount", "h.currency", "h.fee_minor", "h.payee_minor", "h.rail", "h.rail_ref", "h.payer_sent_at", "h.decided_by", "h.rail_release_ref", "h.held_at", "h.released_at", "h.created_at", "h.decision_reason", "h.updated_at", "h.payer_company_id", "h.payee_company_id", "h.fee_held_minor",
    "j.code", "j.title", "j.state as job_state", "j.deadline", "payer.name as payer_name", "payer.handle as payer_handle", faceSql("payer.id").as("payer_face"), "payee.name as payee_name", "payee.handle as payee_handle", faceSql("payee.id").as("payee_face"), "h.fee_bps",
    // whose tick is in: a delivered job waits on the missing one, not on the payer by default
    sql<string[] | null>`(select array_agg(c.by_company_id::text) from confirmations c where c.job_id = j.id)`.as("ticked_by"),
    // a card release that waits for the payee's own Stripe account, not for an operator (QA 2026-12-11)
    // known from the payee's account as soon as it is released, not only once the release job asked Stripe (QA 2026-12-12 #38)
    (payeeAccounts() ? sql<boolean>`(h.rail = 'stripe' and h.state in ('released', 'split') and h.rail_release_ref is null and coalesce(h.payee_minor, 0) > 0 and not exists (select 1 from payout_destinations pd where pd.company_id = h.payee_company_id and pd.rail = 'stripe' and pd.verified_at is not null and pd.removed_at is null))` : sql<boolean>`false`).as("needs_account"),
    sql<boolean>`exists (select 1 from events e where e.subject_type = 'hold' and e.subject_id = h.id and e.name = 'hold.charged_back')`.as("charged_back"),
    // the payer's own share already went back to their card, before the rest of the hold settled (paidByStripe; QA 2026-12-12 #44)
    sql<boolean>`exists (select 1 from payouts po where po.hold_id = h.id and po.company_id = h.payer_company_id)`.as("payer_paid_back"),
    // a wait for the payee's first account delays the hour; a later account never restarts it (QA 2026-12-12 #30)
    sql<Date | null>`(select min(pd.verified_at) from payout_destinations pd where pd.company_id = h.payee_company_id and pd.rail = 'stripe' and pd.verified_at >= h.released_at and not exists (select 1 from payout_destinations o where o.company_id = h.payee_company_id and o.rail = 'stripe' and o.verified_at < h.released_at))`.as("payee_ready_at"),
    sql<string | null>`(select e.data->>'says' from events e where e.subject_type = 'hold' and e.subject_id = h.id and e.name = 'hold.needs_operator' and (h.state <> 'refunded' or e.at >= h.released_at) order by e.at desc limit 1)`.as("rail_says")]);

export type HoldRow = Awaited<ReturnType<typeof holdsOf>>[number];
/** Stripe sends in minutes: unsent after this, a Stripe hold is an operator's (QA 2026-12-12 #30). */
const STRIPE_STALE_MS = 60 * 60_000;
export const STRIPE_STALE_SAYS = "Stripe has not confirmed it within the hour.";
type Owned = { rail: string; state: string; rail_release_ref: string | null; released_at: Date | string | null; updated_at: Date | string; payee_ready_at: Date | string | null; rail_says: string | null; needs_account: boolean | null };
const stripeStale = (r: Owned) => {
  const since = Math.max(new Date(r.released_at ?? r.updated_at).getTime(), r.state !== "refunded" && r.payee_ready_at ? new Date(r.payee_ready_at).getTime() : 0);
  return r.rail === "stripe" && ["released", "split", "refunded"].includes(r.state) && !r.rail_release_ref && !r.needs_account && Date.now() - since >= STRIPE_STALE_MS;
};
/** One rule for screens and automation: Stripe never sends an operator's hold (QA 2026-12-12 #30). */
const operatorOwns = (r: Owned) => r.rail === "stripe" && (!!r.rail_says || stripeStale(r));
/** Who sends it now, said the same on Money, the job page and /ops/money. */
const owner = <R extends Owned>(r: R) => {
  const owned = operatorOwns(r);
  return { ...r, needs_account: r.needs_account && !owned, rail_says: r.rail_says ?? (owned ? STRIPE_STALE_SAYS : null), byStripe: r.rail === "stripe" && !owned };
};
/** One hold as automation sees it, read in the caller's transaction (under its lock). */
export async function holdOwner(q: Tx | ReturnType<typeof db>, holdId: string) {
  const r = await holdRow(q).where("h.id", "=", holdId).executeTakeFirst();
  return r ? { ...r, owned: operatorOwns(r) } : null;
}
const toHold = (companyId: string) => <R extends Owned & { amount: string; fee_minor: string | null; fee_held_minor: string | null; payee_minor: string | null; state: string; payer_company_id: string; rail_release_ref: string | null }>(r: R) =>
  ({ ...owner(r), amount: BigInt(r.amount), /** the price, without Pantara's fee held on top (the take rate) */ priceMinor: BigInt(r.amount) - BigInt(r.fee_held_minor ?? 0), feeHeldMinor: r.fee_held_minor === null ? null : BigInt(r.fee_held_minor), feeMinor: r.fee_minor === null ? null : BigInt(r.fee_minor), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor), /* what left the payer for good: a split returns the remainder */ paidMinor: r.state === "split" ? BigInt(r.payee_minor ?? 0) + BigInt(r.fee_minor ?? 0) : BigInt(r.amount), iAmPayer: r.payer_company_id === companyId, refundPending: r.state === "refunded" && !r.rail_release_ref, releasePending: isReleasePending(r) });
type HoldQuery = ReturnType<typeof holdRow>;
export async function holdsOf(companyId: string, limit = 500, narrow: (q: HoldQuery) => HoldQuery = (q) => q) {
  const rows = await narrow(holdRow()).where((eb) => eb.or([eb("h.payer_company_id", "=", companyId), eb("h.payee_company_id", "=", companyId)])).orderBy("h.created_at", "desc").orderBy("h.id", "desc").limit(limit).execute();
  return rows.map(toHold(companyId));
}

export async function holdForJob(jobId: string) {
  const r = await holdRow().where("h.job_id", "=", jobId).executeTakeFirst();
  return r ? { ...owner(r), amount: BigInt(r.amount), releasePending: isReleasePending(r) } : null;
}

/** Money's lists, each a whole of its own: what you owe, what you paid in (held), what is held for you, what was paid, what went back (25 F-3). */
export const HOLD_LISTS = ["toFund", "paidInHeld", "heldForYouNow", "paid", "refunds"] as const;
export type HoldList = (typeof HOLD_LISTS)[number];
export const isHoldList = (x: unknown): x is HoldList => typeof x === "string" && (HOLD_LISTS as readonly string[]).includes(x);
/** How many cards one list shows on Money before its "see all" (25 F-3). */
export const MONEY_LIST = 50;
// a dispute with nothing paid in is an operator's to decide, not a payment to make (QA 2026-12-12 #42)
const listOf = (me: string) => sql<string | null>`case when h.state in ('released', 'split') then 'paid' when h.state = 'refunded' then 'refunds'
  when h.state = 'pending' and h.payer_company_id = ${me} and not exists (select 1 from jobs jd where jd.id = h.job_id and jd.state = 'disputed') then 'toFund' when h.state in ('held', 'frozen') and h.payer_company_id = ${me} then 'paidInHeld'
  when h.state in ('held', 'frozen') then 'heldForYouNow' end`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The newest MONEY_LIST holds of every list, in one read (a window per list), so no list is cut by another's volume. */
async function listHeads(companyId: string) {
  const ids = sql`(select x.id from (select h.id, ${listOf(companyId)} as list, row_number() over (partition by ${listOf(companyId)} order by h.created_at desc, h.id desc) as rn
    from holds h where h.payer_company_id = ${companyId} or h.payee_company_id = ${companyId}) x where x.list is not null and x.rn <= ${MONEY_LIST})`;
  const rows = await holdRow().where(sql<boolean>`h.id in ${ids}`).orderBy("h.created_at", "desc").orderBy("h.id", "desc").execute();
  return rows.map(toHold(companyId));
}

/** One list, paged by keyset on (created_at, id): `before` is the last hold's id on the page before ("see all", 25 F-3). */
export async function holdListPage(companyId: string, list: HoldList, opts: { before?: string; limit?: number; /** the plan's history window: settled lists end here (Plans "Data") */ since?: Date | null } = {}) {
  const limit = Math.max(1, Math.min(opts.limit ?? MONEY_LIST, MONEY_LIST));
  const before = opts.before && UUID.test(opts.before) ? opts.before : null;
  const got = await holdRow().where((eb) => eb.or([eb("h.payer_company_id", "=", companyId), eb("h.payee_company_id", "=", companyId)])).where(sql<boolean>`${listOf(companyId)} = ${list}`)
    .$if(!!before, (q) => q.where(sql<boolean>`exists (select 1 from holds b where b.id = ${before}::uuid and (h.created_at, h.id) < (b.created_at, b.id))`))
    .$if(!!opts.since && (list === "paid" || list === "refunds"), (q) => q.where("h.created_at", ">=", opts.since!))
    .orderBy("h.created_at", "desc").orderBy("h.id", "desc").limit(limit + 1).execute();
  const rows = got.slice(0, limit).map(toHold(companyId));
  return { rows, next: got.length > limit ? rows[rows.length - 1]!.id : null };
}

// every figure on Money, per currency, summed by Postgres over all of the company's holds: the lists are capped, the figures never are (25 F-3)
const FIGURES = (me: string) => {
  const P = sql`h.payer_company_id = ${me}`, NP = sql`h.payer_company_id <> ${me}`;
  const HF = sql`h.state in ('held', 'frozen')`, RP = releasePendingSql("h"), SET = sql`(h.state in ('released', 'split') and h.rail_release_ref is not null)`;
  // the payee's side of a hold under the take rate is its price: Pantara's fee is held on top of it and never reaches the payee
  const PRICE = sql`(h.amount - coalesce(h.fee_held_minor, 0))`;
  const AMT = sql`h.amount`, NET = sql`coalesce(h.payee_minor, ${PRICE})`, NET0 = sql`coalesce(h.payee_minor, 0)`;
  const PAID = sql`(case when h.state = 'split' then coalesce(h.payee_minor, 0) + coalesce(h.fee_minor, 0) else h.amount end)`;
  return {
    all: [sql`true`, AMT],
    toFund: [sql`${P} and h.state = 'pending' and j.state <> 'disputed'`, AMT], paidIn: [sql`${P} and (${HF} or ${RP})`, AMT], heldForYou: [sql`${NP} and (${HF} or ${RP})`, NET],
    received: [sql`${NP} and ${SET}`, NET0], paidOut: [sql`${P} and ${SET}`, PAID], paidInHeld: [sql`${P} and ${HF}`, AMT], heldForYouNow: [sql`${NP} and ${HF}`, PRICE],
    sendingToYou: [sql`${NP} and ${RP}`, NET], sendingFromYou: [sql`${P} and ${RP}`, PAID], beingSent: [RP, sql`case when ${P} then ${PAID} else coalesce(h.payee_minor, ${PRICE}) end`],
    owed: [sql`${NP} and ((${HF} and j.state in ('delivered', 'confirmed', 'disputed')) or ${RP})`, NET], owing: [sql`${P} and ((h.state = 'pending' and j.state <> 'disputed') or (h.state = 'held' and j.state = 'delivered'))`, AMT],
    // held and not yet delivered: the third of the four states, apart from owed and owing so the four make one whole (legacy "Where it all is")
    heldNow: [sql`${HF} and not (${NP} and j.state in ('delivered', 'confirmed', 'disputed')) and not (${P} and h.state = 'held' and j.state = 'delivered')`, AMT],
    held: [HF, AMT], settled: [SET, sql`case when ${P} then ${PAID} else coalesce(h.payee_minor, 0) end`], paid: [sql`h.state in ('released', 'split')`, AMT], refunds: [sql`h.state = 'refunded'`, AMT],
    // a release the operator has not confirmed is in the balance's ledger but not payable: the same rule as money.requestPayout
    unconfirmedToYou: [sql`${NP} and ${RP} and h.payee_minor is not null`, NET0], refundPending: [sql`${P} and h.state = 'refunded' and h.rail_release_ref is null`, AMT],
    // delivered, paid in, and the payer has not ticked yet: it waits on the payer's tick
    toTick: [sql`${P} and h.state = 'held' and j.state = 'delivered' and not exists (select 1 from confirmations c where c.job_id = j.id and c.by_company_id = h.payer_company_id)`, AMT],
  } as const;
};
export type Figure = keyof ReturnType<typeof FIGURES>;

/** The four states of the viewer's money, one whole: owed to you, you owe, held (not yet delivered), settled (legacy/src/lib/money.ts linesFor). */
export const MONEY_STATES = ["owed", "owing", "held", "settled"] as const;
export type MoneyState = (typeof MONEY_STATES)[number];
export const isMoneyState = (x: unknown): x is MoneyState => typeof x === "string" && (MONEY_STATES as readonly string[]).includes(x);
const STATE_FIGURE: Record<MoneyState, Figure> = { owed: "owed", owing: "owing", held: "heldNow", settled: "settled" };
/** Whose holds count as the viewer's money: their own company's, demo or not, so a demo account sees its own money.
 *  The shared demo-row rule replaces this one function when it lands. */
export const viewerHolds = (companyId: string) => sql<boolean>`(h.payer_company_id = ${companyId} or h.payee_company_id = ${companyId})`;

/** The jobs behind one state's figure, largest first: the same condition and the same amount the figure sums, so the tiles add up to it. */
export async function stateRows(companyId: string, state: MoneyState, limit: number) {
  const [cond, val] = FIGURES(companyId)[STATE_FIGURE[state]];
  const rows = await holdRow().select(sql<string>`(${val})::text`.as("shown")).where(viewerHolds(companyId)).where(sql<boolean>`${cond}`)
    .orderBy(sql`${val}`, "desc").orderBy("h.created_at", "desc").orderBy("h.id", "desc").limit(Math.max(1, Math.min(limit, 200))).execute();
  return rows.map((r) => ({ ...toHold(companyId)(r), shown: BigInt(r.shown) }));
}
export type StateRow = Awaited<ReturnType<typeof stateRows>>[number];
export const stateFigure = (state: MoneyState): Figure => STATE_FIGURE[state];
type ByCurrency = Record<string, bigint>;

/** Per figure: the sum and the count in each currency, and the count over every currency. */
export async function moneyFigures(companyId: string) {
  const f = FIGURES(companyId); const keys = Object.keys(f) as Figure[];
  const cols = keys.flatMap((k) => { const [cond, val] = f[k]; return [sql`coalesce(sum(${val}) filter (where ${cond}), 0)::text`.as(`s_${k}`), sql`count(*) filter (where ${cond})`.as(`n_${k}`)]; });
  const rows = await db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").select("h.currency").select(cols as never)
    .where((eb) => eb.or([eb("h.payer_company_id", "=", companyId), eb("h.payee_company_id", "=", companyId)])).groupBy("h.currency").execute() as unknown as Record<string, string>[];
  const sum = {} as Record<Figure, ByCurrency>, nBy = {} as Record<Figure, Record<string, number>>, n = {} as Record<Figure, number>;
  for (const k of keys) { sum[k] = {}; nBy[k] = {}; n[k] = 0; }
  for (const r of rows) for (const k of keys) {
    const c = Number(r[`n_${k}`]); if (!c) continue;
    sum[k][r.currency!] = BigInt(r[`s_${k}`]!); nBy[k][r.currency!] = c; n[k] += c;
  }
  return { sum, nBy, n };
}

/** Four positions, each opening the jobs behind it (SCOPE Figure 7; design/08 §Money dashboard). Figures over every hold; lists capped at MONEY_LIST each. */
export async function dashboard(companyId: string) {
  const [holds, fig, balances, pendingPayouts, invoices, payouts, destinations, cutsBack] = await Promise.all([
    listHeads(companyId), moneyFigures(companyId),
    db().selectFrom("ledger_entries").select(["currency", sql<string>`sum(amount)::text`.as("bal")]).where("company_id", "=", companyId).groupBy("currency").execute(),
    db().selectFrom("payouts").select(["currency", sql<string>`sum(amount)::text`.as("bal")]).where("company_id", "=", companyId).where("state", "in", ["requested", "sent"]).groupBy("currency").execute(),
    invoicesOf(companyId), payoutsOf(companyId), destinationsOf(companyId), cutsBackOf(companyId)]);
  const { sum: s } = fig;
  const owed = holds.filter((r) => !r.iAmPayer && ((r.state === "held" || r.state === "frozen") && ["delivered", "confirmed", "disputed"].includes(r.job_state) || r.releasePending));
  const owing = holds.filter((r) => r.iAmPayer && (r.state === "pending" || (r.state === "held" && r.job_state === "delivered")));
  const held = holds.filter((r) => r.state === "held" || r.state === "frozen");
  const settled = holds.filter((r) => (r.state === "released" || r.state === "split") && !!r.rail_release_ref);
  const available: ByCurrency = {};
  for (const b of balances) available[b.currency] = BigInt(b.bal);
  for (const p of pendingPayouts) available[p.currency] = (available[p.currency] ?? 0n) - BigInt(p.bal);
  for (const [c, v] of Object.entries(s.unconfirmedToYou)) if (v) available[c] = (available[c] ?? 0n) - v;
  // by direction, so that no figure adds money going out to money coming in (clarity review, 2026-10-15)
  const toFund = holds.filter((r) => r.iAmPayer && r.state === "pending");
  const paidIn = holds.filter((r) => r.iAmPayer && (r.state === "held" || r.state === "frozen" || r.releasePending));
  const heldForYou = holds.filter((r) => !r.iAmPayer && (r.state === "held" || r.state === "frozen" || r.releasePending));
  const received = settled.filter((r) => !r.iAmPayer);
  const paidOut = settled.filter((r) => r.iAmPayer);
  const refunds = holds.filter((r) => r.state === "refunded");
  // released by both ticks, not yet confirmed by the operator: no longer held, so the lists show it as released, "being confirmed" (paidIn/heldForYou keep it)
  const beingSent = holds.filter((r) => r.releasePending);
  const paidInHeld = paidIn.filter((r) => !r.releasePending);
  const heldForYouNow = heldForYou.filter((r) => !r.releasePending);
  const toTick = paidInHeld.filter((h) => h.state === "held" && h.job_state === "delivered" && !(h.ticked_by ?? []).includes(h.payer_company_id)); // ticked already: it waits on the holder
  const payoutsRequested: ByCurrency = {};
  for (const p of pendingPayouts) payoutsRequested[p.currency] = BigInt(p.bal);
  return {
    owed, owing, held, settled, holds,
    toFund, paidIn, heldForYou, received, paidOut, refunds, payoutsRequested, beingSent, paidInHeld, heldForYouNow, toTick,
    /** how many holds are behind each figure, over every hold (a list shows at most MONEY_LIST) */ n: fig.n, nBy: fig.nBy, sums: s,
    direction: { toFund: s.toFund, paidIn: s.paidIn, heldForYou: s.heldForYou, received: s.received, paidOut: s.paidOut, paidInHeld: s.paidInHeld, heldForYouNow: s.heldForYouNow,
      sendingToYou: s.sendingToYou, sendingFromYou: s.sendingFromYou }, // a split sends only the share; the rest is the payer's again
    totals: { owed: s.owed, owing: s.owing, held: s.held, settled: s.settled },
    available, invoices, payouts, destinations, cutsBack,
  };
}

/** What a lower agreed price gave back to the payer, one row per agreed change (acts/extras.ts priceAgreed books it as `cut:<change>:<piece>`). */
export async function cutsBackOf(companyId: string) {
  const rows = await db().selectFrom("ledger_entries as le").innerJoin("holds as h", "h.id", "le.hold_id").innerJoin("jobs as j", "j.id", "h.job_id")
    .select([sql<string>`split_part(le.ref, ':', 2)`.as("change_id"), sql<Date>`min(le.at)`.as("at"), sql<string>`(-sum(le.amount))::text`.as("amount"), "le.currency", "h.rail", "j.code", "j.title"])
    .where("h.payer_company_id", "=", companyId).where("le.ref", "like", "cut:%").where("le.account", "like", "custody:%")
    .groupBy([sql`split_part(le.ref, ':', 2)`, "le.currency", "h.rail", "j.code", "j.title"]).orderBy(sql`min(le.at)`, "desc").limit(100).execute();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount) }));
}

export async function invoicesOf(companyId: string) {
  const rows = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").leftJoin("companies as f", "f.id", "i.from_company_id").innerJoin("companies as t", "t.id", "i.to_company_id")
    .select(["i.id", "i.number", "i.kind", "i.amount", "i.fee_minor", "i.currency", "i.state", "i.issued_at", "i.paid_at", "j.code", "j.title", "f.name as from_name", faceSql("f.id").as("from_face"), "t.name as to_name", faceSql("t.id").as("to_face"), "i.from_company_id", "i.to_company_id"])
    .where((eb) => eb.or([eb("i.from_company_id", "=", companyId), eb("i.to_company_id", "=", companyId)])).orderBy("i.created_at", "desc").limit(200).execute();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount) }));
}

export async function invoiceByNumber(number: string, companyId: string | null, operator = false) {
  const r = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").leftJoin("companies as f", "f.id", "i.from_company_id").innerJoin("companies as t", "t.id", "i.to_company_id")
    .select(["i.id", "i.job_id", "i.number", "i.kind", "i.amount", "i.fee_minor", "i.vat_minor", "i.currency", "i.state", "i.issued_at", "i.paid_at", "i.due_at", "i.void_reason", "i.hold_id", "i.from_company_id", "i.to_company_id", "j.code", "j.title", "j.confirmed_at", "f.name as from_name", "f.handle as from_handle", faceSql("f.id").as("from_face"), "f.location as from_location", "f.vat_number as from_vat", faceSql("t.id").as("to_face"), "t.name as to_name", "t.handle as to_handle", "t.location as to_location", "t.vat_number as to_vat"])
    .where("i.number", "=", number.toUpperCase()).executeTakeFirst();
  if (!r) return null;
  if (!operator && (!companyId || (r.from_company_id !== companyId && r.to_company_id !== companyId))) return null; // a fee invoice has no from-company: a viewer without a company matches nothing
  return { ...r, amount: BigInt(r.amount), vat_minor: BigInt(r.vat_minor) };
}

export async function payoutsOf(companyId: string) {
  const rows = await db().selectFrom("payouts as p").innerJoin("payout_destinations as d", "d.id", "p.destination_id").select(["p.id", "p.amount", "p.currency", "p.state", "p.rail_ref", "p.error", "p.created_at", "d.label", "d.masked"]).where("p.company_id", "=", companyId).orderBy("p.created_at", "desc").limit(100).execute();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount) }));
}

export async function destinationsOf(companyId: string) {
  return db().selectFrom("payout_destinations").select(["id", "rail", "label", "masked", "currency", "verified_at", "created_at"]).where("company_id", "=", companyId).where("removed_at", "is", null).orderBy("created_at").execute();
}

/** The operator's money queue: receipts to confirm, releases and refunds to record, disputes to decide, payouts to send. */
export async function opsMoney() {
  const holds = (await holdRow().where((eb) => eb.or([
    eb.and([eb("h.state", "=", "pending"), eb("h.rail_ref", "is not", null), eb("h.rail", "in", ["manual", "usdc"])]), // a transfer somebody says they made, on any rail an operator confirms
    eb.and([eb("h.state", "in", ["released", "split", "refunded"]), eb("h.rail_release_ref", "is", null)]),
    eb("h.state", "=", "frozen"),
  ])).orderBy("h.updated_at", "asc").execute()).map((r) => ({ ...owner(r), amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) }));
  const payouts = (await db().selectFrom("payouts as p").innerJoin("payout_destinations as d", "d.id", "p.destination_id").innerJoin("companies as c", "c.id", "p.company_id")
    .select(["p.id", "p.amount", "p.currency", "p.state", "p.rail", "p.created_at", "d.label", "d.rail_ref as destination", "c.name as company_name"]).where("p.state", "in", ["requested", "sent"]).orderBy("p.created_at").execute()).map((r) => ({ ...r, amount: BigInt(r.amount), destination: openSecret(r.destination) ?? (r.destination ? UNOPENED : "") }));
  const webhooks = await db().selectFrom("rail_webhooks").select(["id", "rail", "event_id", "kind", "received_at", "processed_at", "error"]).orderBy("received_at", "desc").limit(30).execute();
  // money held on a job delivered more than seven days ago with no second tick: nobody can release it but the parties, so the operator sees it and can ask (design/08 §Disagreement)
  const waiting = (await holdRow().select("j.delivered_at").where("h.state", "=", "held").where("j.state", "=", "delivered").where("j.delivered_at", "<", new Date(Date.now() - 7 * 86400_000)).orderBy("j.delivered_at", "asc").limit(100).execute())
    .map((r) => ({ ...r, amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) }));
  // delivered, never funded: the payer owes a hold that nothing will release; the operator asks or decides
  const unfunded = (await holdRow().select("j.delivered_at").where("h.state", "=", "pending").where("h.rail_ref", "is", null).where("j.state", "in", ["delivered", "confirmed"]).orderBy("j.delivered_at", "asc").limit(100).execute())
    .map((r) => ({ ...r, amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) }));
  // a disputed job with no frozen hold: nothing held, never funded, or funded after the dispute opened. Each still needs a decision (27 S-1)
  const disputedJobs = (await db().selectFrom("jobs as j").innerJoin("companies as p", "p.id", "j.company_id").leftJoin("companies as hc", "hc.id", "j.holder_company_id")
    .leftJoin("holds as h", (jn) => jn.onRef("h.job_id", "=", "j.id").on("h.state", "in", ["pending", "held"]))
    .select(["j.id", "j.code", "j.title", "j.price", "j.currency", "j.updated_at", "p.name as poster_name", "hc.name as holder_name", "h.state as hold_state", "h.amount as hold_amount", "h.rail as hold_rail", "h.fee_held_minor as hold_fee_held",
      sql<string | null>`(select e.data->>'reason' from events e where e.subject_id = j.id and e.name = 'job.disputed' order by e.at desc limit 1)`.as("reason")])
    .where("j.state", "=", "disputed").where((eb) => eb.not(eb.exists(eb.selectFrom("holds as f").select("f.id").whereRef("f.job_id", "=", "j.id").where("f.state", "=", "frozen"))))
    .orderBy("j.updated_at", "asc").limit(200).execute()).map((r) => ({ ...r, price: BigInt(r.price), holdAmount: r.hold_amount === null ? null : BigInt(r.hold_amount) }));
  return {
    waiting, unfunded, disputedJobs,
    // a payer who said it is sent first, oldest claim first: that money should be in the account (0055)
    // a transfer said to be sent on a job that ended before it arrived: it may still come, and then it goes straight back
    lateClaims: (await holdRow().where("h.state", "=", "cancelled").where("h.payer_sent_at", "is not", null).orderBy("h.payer_sent_at", "asc").limit(200).execute())
      .map((r) => ({ ...r, amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) })),
    receipts: holds.filter((h) => h.state === "pending").sort((a, b) => (a.payer_sent_at ? 0 : 1) - (b.payer_sent_at ? 0 : 1) || +new Date(a.payer_sent_at ?? 0) - +new Date(b.payer_sent_at ?? 0)),
    releases: holds.filter((h) => h.state === "released" || h.state === "split"),
    refunds: holds.filter((h) => h.state === "refunded"),
    disputes: holds.filter((h) => h.state === "frozen"),
    payouts, webhooks,
  };
}

/** The work invoice a settled job produced, for the job page to name. */
export async function invoiceForJob(jobId: string) {
  return db().selectFrom("invoices").select(["number", "amount", "currency"]).where("job_id", "=", jobId).where("kind", "=", "work").executeTakeFirst();
}

export type Stray = { ref: string; amount: bigint | null; currency: string | null; stale: boolean; state: "returning" | "operator" | "returned"; subjectType?: string; subjectId?: string; at?: Date; why?: string };
/** A return not settled after this is a person's, whatever the queue did: no line reads "being returned" for ever (QA 15 Dec R-5). */
export const STRAY_OPERATOR_AFTER_MS = 2 * 3600_000;
async function straysOf(subjectIds: string[]): Promise<Stray[]> {
  if (!subjectIds.length) return [];
  const evs = await db().selectFrom("events").select(["name", "data", "at", "subject_type", "subject_id"]).where("subject_id", "in", subjectIds)
    .where("name", "in", ["payment.unmatched", "payment.refunded", "payment.refund_refused"]).orderBy("at").execute();
  const said = (name: string, ref: string) => evs.some((e) => e.name === name && (e.data as { ref?: string }).ref === ref);
  return evs.filter((e) => e.name === "payment.unmatched").map((e) => {
    const d = e.data as { ref: string; paidMinor?: string | null; currency?: string | null; stale?: boolean; refund?: boolean; why?: string };
    const late = !d.refund || Date.now() - new Date(e.at).getTime() > STRAY_OPERATOR_AFTER_MS;
    return { ref: d.ref, amount: d.paidMinor ? BigInt(d.paidMinor) : null, currency: d.currency ?? null, stale: !!d.stale,
      state: said("payment.refunded", d.ref) ? "returned" : said("payment.refund_refused", d.ref) || late ? "operator" : "returning",
      subjectType: e.subject_type, subjectId: e.subject_id, at: new Date(e.at), why: d.why ?? "" };
  });
}
/** Payments for a job that were not taken (money/jobs.ts unmatched), on every hold of it the company paid, with how far their return got (QA 15 Dec L-M2). */
export async function strayPayments(jobId: string, companyId: string): Promise<Stray[]> {
  const hs = await db().selectFrom("holds").select("id").where("job_id", "=", jobId).where("payer_company_id", "=", companyId).execute();
  return straysOf(hs.map((h) => h.id));
}
/** Plan payments that were not taken (a plan cancelled before its payment came in), for the plan page (QA 15 Dec R-5). */
export async function strayPlanPayments(companyId: string, investor: boolean): Promise<Stray[]> {
  const ids = investor ? await db().selectFrom("investor_subscriptions").select("id").where("company_id", "=", companyId).where("state", "=", "cancelled").execute()
    : await db().selectFrom("subscriptions").select("id").where("company_id", "=", companyId).where("state", "=", "cancelled").execute();
  return straysOf(ids.map((r) => r.id));
}
/** For the operator: payments not taken that a person returns (Stripe refused, no payment intent, or the queue gave up), oldest first. */
export const STRAYS_SHOWN = 200;
export async function straysForOps(): Promise<{ rows: Stray[]; more: number }> {
  const evs = await db().selectFrom("events").select("subject_id").distinct().where("name", "=", "payment.unmatched").execute(); // no age limit: an old one never drops off (QA 15 Dec round 6)
  const all = (await straysOf(evs.map((e) => e.subject_id))).filter((x) => x.state === "operator").sort((a, b) => a.at!.getTime() - b.at!.getTime());
  return { rows: all.slice(0, STRAYS_SHOWN), more: Math.max(0, all.length - STRAYS_SHOWN) };
}

export type OutsideFee = { number: string; state: string; amount: bigint; currency: string; due_at: Date | null; void_reason: string | null };
/** A job paid outside Pantara: its fee invoice as it stands (the live one, else the last voided), for its poster (QA 15 Dec R-3). */
export async function outsideFeeOf(jobId: string, companyId: string): Promise<OutsideFee | null> {
  const r = await db().selectFrom("invoices").select(["number", "state", "amount", "currency", "due_at", "void_reason"]).where("job_id", "=", jobId).where("to_company_id", "=", companyId)
    .where("kind", "=", "fee").where("hold_id", "is", null).orderBy(sql`state = 'void'`).orderBy("created_at", "desc").executeTakeFirst();
  return r ? { ...r, amount: BigInt(r.amount) } : null;
}

