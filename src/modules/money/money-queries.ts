// Money, cut the prototype's way (legacy/src/app/money/page.tsx): where it all stands, where it sits, the jobs behind each figure,
// what it is paid in, how one settled job split, what is frozen and what went back. Built on dashboard(), so every figure is the
// same rows the direction tiles count. Nothing is ever summed across currencies: each figure is per currency, and the page leads
// with the currency most of the holds are in.
import { db } from "@/core/db/client";
import { dashboard, type HoldRow } from "./queries";

type ByCurrency = Record<string, bigint>;
const sum = (rows: HoldRow[], pick: (r: HoldRow) => bigint): ByCurrency => {
  const by: ByCurrency = {};
  for (const r of rows) by[r.currency] = (by[r.currency] ?? 0n) + pick(r);
  return by;
};

/** One currency's four positions; `settled` is received less paid out, netted both ways, and `net` is settled plus owed, minus owing. */
export type Position = { currency: string; owed: bigint; owing: bigint; held: bigint; received: bigint; paidOut: bigint; settled: bigint; net: bigint; jobs: number };

export async function moneyBoard(companyId: string) {
  const d = await dashboard(companyId);
  const received = sum(d.received, (r) => r.payeeMinor ?? 0n);
  const paidOut = sum(d.paidOut, (r) => r.paidMinor);
  const refundPendingRows = d.refunds.filter((r) => r.refundPending && r.iAmPayer); // money on its way back to you
  const refundPending = sum(refundPendingRows, (r) => r.amount);

  const counts: Record<string, number> = {};
  for (const r of d.holds) counts[r.currency] = (counts[r.currency] ?? 0) + 1;
  const currencies = Object.keys(counts).sort((a, b) => counts[b]! - counts[a]! || (a === "GBP" ? -1 : b === "GBP" ? 1 : a.localeCompare(b)));
  const positions: Position[] = currencies.map((c) => {
    const owed = d.totals.owed[c] ?? 0n; const owing = d.totals.owing[c] ?? 0n;
    const rec = received[c] ?? 0n; const out = paidOut[c] ?? 0n; const settled = rec - out;
    return { currency: c, owed, owing, held: d.totals.held[c] ?? 0n, received: rec, paidOut: out, settled, net: settled + owed - owing, jobs: counts[c]! };
  });

  // where it sits: the five direction sets partition every hold that is not refunded or cancelled, so a band of them is a whole
  const where = currencies.map((c) => ({
    currency: c,
    parts: [
      { key: "toFund", value: sumOne(d.toFund, c, (r) => r.amount), n: d.toFund.filter((r) => r.currency === c).length },
      { key: "paidIn", value: sumOne(d.paidIn, c, (r) => r.amount), n: d.paidIn.filter((r) => r.currency === c).length },
      { key: "heldForYou", value: sumOne(d.heldForYou, c, (r) => r.payeeMinor ?? r.amount), n: d.heldForYou.filter((r) => r.currency === c).length },
      { key: "received", value: sumOne(d.received, c, (r) => r.payeeMinor ?? 0n), n: d.received.filter((r) => r.currency === c).length },
      { key: "paidOut", value: sumOne(d.paidOut, c, (r) => r.paidMinor), n: d.paidOut.filter((r) => r.currency === c).length },
    ] as const,
  })).filter((w) => w.parts.some((p) => p.value > 0n));

  // how one settled job split: the most recent hold that released with a recorded fee
  const split = d.holds.find((r) => (r.state === "released" || r.state === "split") && r.payeeMinor !== null && r.feeMinor !== null) ?? null;
  const cascade = split ? {
    code: split.code, title: split.title, currency: split.currency, amount: split.amount, iAmPayer: split.iAmPayer, pending: split.releasePending,
    payee: split.payee_name, payer: split.payer_name,
    parts: [
      { key: "holder", label: "The holder", who: split.payee_name, value: split.payeeMinor!, why: "The company that did the work and delivered it against the criteria." },
      { key: "fee", label: "Platform fee", who: "Pantara", value: split.feeMinor!, why: "Pantara's own share, taken from the hold when it releases and invoiced on its own." },
      ...(split.amount - split.payeeMinor! - split.feeMinor! > 0n ? [{ key: "back", label: "Back to the payer", who: split.payer_name, value: split.amount - split.payeeMinor! - split.feeMinor!, why: "An operator split the hold after a dispute; this part went back to the company that paid it in." }] : []),
    ],
  } : null;

  const frozen = d.holds.filter((r) => r.state === "frozen");
  const fields = await fieldsFor(d.holds.map((r) => r.job_id));
  return { ...d, receivedBy: received, paidOutBy: paidOut, refundPending, refundPendingRows, currencies, positions, lead: positions[0] ?? null, where, cascade, frozen, fields };
}
export type MoneyBoard = Awaited<ReturnType<typeof moneyBoard>>;

function sumOne(rows: HoldRow[], c: string, pick: (r: HoldRow) => bigint) {
  let t = 0n; for (const r of rows) if (r.currency === c) t += pick(r); return t;
}

/** The field of each job behind a hold, so a hold's card wears its field's rule and mark. */
export type FieldHue = { id: string; name: string; hue: { solid: string; room: string; deep: string } };
async function fieldsFor(jobIds: string[]): Promise<Record<string, FieldHue>> {
  if (jobIds.length === 0) return {};
  const rows = await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id")
    .select(["j.id as job_id", "f.id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep"]).where("j.id", "in", [...new Set(jobIds)]).execute();
  return Object.fromEntries(rows.map((r) => [r.job_id, { id: r.id, name: r.name, hue: { solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep } }]));
}
