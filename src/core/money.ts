// Money is bigint minor units + a currency (GUIDELINES §7). Two decimals everywhere we display, USDC included.
export const CURRENCIES = ["GBP", "EUR", "USD", "USDC"] as const;
export type Currency = (typeof CURRENCIES)[number];
const SYMBOL: Record<Currency, string> = { GBP: "£", EUR: "€", USD: "$", USDC: "" };
/** What goes before and after a figure: a coin is said after it ("232,342 USDC"), never with a dollar sign or its code in front. */
export function affix(currency: string): { before: string; after: string } {
  if (currency === "USDC") return { before: "", after: " USDC" };
  return { before: SYMBOL[currency as Currency] ?? `${currency} `, after: "" };
}

/** The most one job may be priced at, in minor units of any currency: 10,000,000.00. A larger figure is a typo or a probe, and it would skew
 *  price percentiles and fee maths for everyone (25 I-4). */
export const MAX_PRICE_MINOR = 1_000_000_000n;

/** "1,250.50" → 125050n; refuses more than two decimals or anything that is not a number. */
export function toMinor(text: string): bigint | null {
  const clean = text.replace(/[,\s]/g, "");
  const m = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!m) return null;
  const whole = BigInt(m[1]!);
  const frac = m[2] ? BigInt(m[2].padEnd(2, "0")) : 0n;
  return whole * 100n + frac;
}

/** Minor units as a plain decimal for a form field, a URL or a rail's words: 125050n → "1250.50". Exact for any bigint (26 Q-32). */
export function toDecimalString(minor: bigint | number | string): string {
  const n = BigInt(minor); const abs = n < 0n ? -n : n;
  return `${n < 0n ? "-" : ""}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
}

/** A price as typed in a box: whole units when there are no pence ("50000"), else "50000.50". */
export function toInputString(minor: bigint | number | string): string {
  const s = toDecimalString(minor);
  return s.endsWith(".00") ? s.slice(0, -3) : s;
}

export function fmt(minor: bigint | number | string, currency: string): string {
  const n = BigInt(minor);
  const neg = n < 0n;
  const abs = neg ? -n : n;
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (abs % 100n).toString().padStart(2, "0");
  const { before, after } = affix(currency);
  return `${neg ? "−" : ""}${before}${whole}${frac === "00" ? "" : `.${frac}`}${after}`;
}

/** Fee in minor units: round half to even on price × bps / 10000 (design/08). */
export function feeFor(priceMinor: bigint, bps: number): bigint {
  const num = priceMinor * BigInt(bps);
  const q = num / 10000n, r = num % 10000n;
  if (r * 2n < 10000n) return q;
  if (r * 2n > 10000n) return q + 1n;
  return q % 2n === 0n ? q : q + 1n;
}

/** Pantara's take rate (Take-Rate doc, 2026-10-26; design/calls/2026-10-26-kirill-money-docs.md §3): 12% on the first 10,000 of a brick and
 *  6% on the rest, at least 5 and at most 50,000, in the same nominal figures in every currency. The buyer pays it on top of the price; the
 *  worker keeps the whole price. In minor units; each band rounds half to even like feeFor. */
export const TAKE_RATE = { bandMinor: 1_000_000n, lowBps: 1200, highBps: 600, minMinor: 500n, capMinor: 5_000_000n } as const;
export function takeRate(totalMinor: bigint): bigint {
  if (totalMinor <= 0n) return 0n;
  const low = totalMinor < TAKE_RATE.bandMinor ? totalMinor : TAKE_RATE.bandMinor;
  const fee = feeFor(low, TAKE_RATE.lowBps) + feeFor(totalMinor - low, TAKE_RATE.highBps);
  return fee < TAKE_RATE.minMinor ? TAKE_RATE.minMinor : fee > TAKE_RATE.capMinor ? TAKE_RATE.capMinor : fee;
}
/** The fee on one part of a brick paid after `beforeMinor` already was (milestones, an up-front part, a raise): it follows the running total,
 *  so the first 10,000 always carries 12% (Take-Rate §3: $25k in $5k / $10k / $10k pays $600 / $900 / $600). */
export const takeRateOnPart = (beforeMinor: bigint, partMinor: bigint): bigint => takeRate(beforeMinor + partMinor) - takeRate(beforeMinor);
/** The take rate in words, from TAKE_RATE itself so the sentence the Studio reads can never drift from the fee it charges (client chat
 *  2026-12-07: the Studio said it had "no figure for Pantara's fee"). */
const plain = (minor: bigint) => toDecimalString(minor).replace(/\.00$/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",").replace(/(\.\d*),/g, "$1");
/** No fee on top of a USDC job held in Pantara's escrow (the default `hold`): its escrow keeps the posting company's plan share (fee_bps) out
 *  of the worker's pay instead (money/events.ts ensureHold, DEVIATIONS 2026-11-09). Paid outside Pantara (`hold: "none"`) it is invoiced the
 *  fee like any job (money/acts/owed.ts chargeOutsideFee). */
export const noFeeOnTop = (currency: string, hold?: string) => currency === "USDC" && hold !== "none";
export const TAKE_RATE_RULE = `Pantara's fee on a job is ${TAKE_RATE.lowBps / 100}% of its price up to ${plain(TAKE_RATE.bandMinor)} and ${TAKE_RATE.highBps / 100}% of the rest, at least ${plain(TAKE_RATE.minMinor)} and at most ${plain(TAKE_RATE.capMinor)} per job, in the job's own currency; the company that posts the job pays it on top of the price and the worker keeps the whole price. A USDC job held in Pantara's escrow has no fee on top: the escrow keeps a share of the worker's pay set by the posting company's plan; a USDC job paid outside Pantara pays the fee like any other.`;
/** "Worker receives $1,000 · you pay $1,120 including Pantara's fee" (Take-Rate §3 display). */
/** A job's price with the fee its poster pays on top: none on a USDC job held in escrow. */
export const withFee = (priceMinor: bigint, currency: string, hold?: string) => priceMinor + (noFeeOnTop(currency, hold) ? 0n : takeRate(priceMinor));
export const takeRateSays = (priceMinor: bigint, currency: string) => `Worker receives ${fmt(priceMinor, currency)} · you pay ${fmt(priceMinor + takeRate(priceMinor), currency)} including Pantara's fee`;

/** How long the operator's confirmation of a release takes on the manual rail, said wherever a release waits on it (26 C-32; SCOPE journey
 *  08). Our default target until the client sets one (DEVIATIONS 2026-10-18). */
export const RELEASE_CONFIRM_WITHIN = "within two working days";

/** A currency in words beside its code, for a choice ("GBP · Pound sterling"), so nobody has to know the code. */
export const CURRENCY_NAME: Record<Currency, string> = { GBP: "Pound sterling", EUR: "Euro", USD: "US dollar", USDC: "USD Coin (a dollar stablecoin)" };
export const currencyLabel = (c: string) => (c in CURRENCY_NAME ? `${c} · ${CURRENCY_NAME[c as Currency]}` : c);

/** Why a card payment cannot be sent by Stripe, said to both sides when it settled in another currency (PAY-42, QA 2026-12-12); null else. */
export function settledNote(says: string | null | undefined): string | null {
  const m = /^The payment settled in ([A-Z]{3,4}), not ([A-Z]{3,4})/.exec(says ?? "");
  return m ? `The card payment settled in ${m[1]}, not ${m[2]}, so Stripe cannot send it on` : null;
}
