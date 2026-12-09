// Money, cut the prototype's way (legacy/src/app/money/page.tsx): where it all stands, where it sits, the jobs behind each figure,
// what it is paid in, how one settled job split, what is frozen and what went back. Built on dashboard(), so every figure is the
// same rows the direction tiles count. Nothing is ever summed across currencies: each figure is per currency, and the page leads
// with the currency most of the holds are in.
import { planFor } from "@/core/plans";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { countsForSql } from "@/core/settled";
import { faceSql } from "@/core/faces";
import { dashboard, holdsOf, holdListPage, type HoldList } from "./queries";

/** One currency's four positions; `settled` is received less paid out, netted both ways, and `net` is settled plus owed, minus owing. */
export type Position = { currency: string; owed: bigint; owing: bigint; held: bigint; received: bigint; paidOut: bigint; settled: bigint; net: bigint; jobs: number };

export async function moneyBoard(companyId: string) {
  const [d, split] = await Promise.all([dashboard(companyId), lastSplit(companyId)]);
  // every figure here is the SQL aggregate over all the company's holds; the lists below are capped (25 F-3)
  const received = d.direction.received;
  const paidOut = d.direction.paidOut;
  const refundPendingRows = d.refunds.filter((r) => r.refundPending && r.iAmPayer); // money on its way back to you
  const refundPending = d.sums.refundPending;

  const counts = d.nBy.all;
  const currencies = Object.keys(counts).sort((a, b) => counts[b]! - counts[a]! || (a === "GBP" ? -1 : b === "GBP" ? 1 : a.localeCompare(b)));
  const positions: Position[] = currencies.map((c) => {
    const owed = d.totals.owed[c] ?? 0n; const owing = d.totals.owing[c] ?? 0n;
    const rec = received[c] ?? 0n; const out = paidOut[c] ?? 0n; const settled = rec - out;
    return { currency: c, owed, owing, held: d.totals.held[c] ?? 0n, received: rec, paidOut: out, settled, net: settled + owed - owing, jobs: counts[c]! };
  });

  // where it sits: the five direction sets partition every hold that is not refunded or cancelled, so a band of them is a whole
  const part = (key: "toFund" | "paidIn" | "heldForYou" | "received" | "paidOut", c: string) => ({ key, value: d.sums[key][c] ?? 0n, n: d.nBy[key][c] ?? 0 });
  const where = currencies.map((c) => ({
    currency: c,
    parts: [part("toFund", c), part("paidIn", c), part("heldForYou", c), part("received", c), part("paidOut", c)] as const,
  })).filter((w) => w.parts.some((p) => p.value > 0n));

  // how one settled job split: the most recent hold that released with a recorded fee
  const cascade = split ? {
    code: split.code, title: split.title, currency: split.currency, amount: split.amount, iAmPayer: split.iAmPayer, pending: split.releasePending,
    payee: split.payee_name, payer: split.payer_name,
    parts: [
      { key: "holder", label: "The holder", who: split.payee_name, face: split.payee_face, value: split.payeeMinor!, why: "The company that did the work and delivered it against the criteria." },
      { key: "fee", label: "Platform fee", who: "Pantara", value: split.feeMinor!, why: split.feeHeldMinor !== null ? "Pantara's fee: 12% of the first 10,000 and 6% above, paid by the buyer on top of the price and kept on what was released; invoiced to the buyer on its own." : "Pantara's own share, taken from the hold when it releases and invoiced on its own." },
      ...(split.amount - split.payeeMinor! - split.feeMinor! > 0n ? [{ key: "back", label: "Back to the payer", who: split.payer_name, face: split.payer_face, value: split.amount - split.payeeMinor! - split.feeMinor!, why: "An operator split the hold after a dispute; this part went back to the company that paid it in." }] : []),
    ],
  } : null;

  const frozen = d.holds.filter((r) => r.state === "frozen");
  const fields = await fieldsFor(d.holds.map((r) => r.job_id));
  return { ...d, receivedBy: received, paidOutBy: paidOut, refundPending, refundPendingRows, currencies, positions, lead: positions[0] ?? null, where, cascade, frozen, fields };
}
export type MoneyBoard = Awaited<ReturnType<typeof moneyBoard>>;

/** One list of Money, paged ("see all"): its rows and the fields their cards wear. */
export async function moneyList(companyId: string, list: HoldList, before?: string) {
  // the plan's statement history (Plans "Data": 90 days, 2 years, everything): what is still open is always listed, settled work to the window
  const days = (await planFor(db(), companyId)).features.history_days;
  const since = days ? new Date(Date.now() - days * 86_400_000) : null;
  const page = { ...(await holdListPage(companyId, list, { before, since })), historyDays: list === "paid" || list === "refunds" ? days : null };
  return { ...page, fields: await fieldsFor(page.rows.map((r) => r.job_id)) };
}

/** The field of each job behind a hold, so a hold's card wears its field's rule and mark. */
export type FieldHue = { id: string; name: string; hue: { solid: string; room: string; deep: string }; /** the picture the job's card wears (jobs.card_bg), none: its field's colours */ cardBg: number | null };
async function lastSplit(companyId: string) {
  return (await holdsOf(companyId, 1, (q) => q.where("h.state", "in", ["released", "split"]).where("h.payee_minor", "is not", null).where("h.fee_minor", "is not", null)))[0] ?? null;
}

export async function fieldsFor(jobIds: string[]): Promise<Record<string, FieldHue>> {
  if (jobIds.length === 0) return {};
  const rows = await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id")
    .select(["j.id as job_id", "j.card_bg", "f.id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep"]).where("j.id", "in", [...new Set(jobIds)]).execute();
  return Object.fromEntries(rows.map((r) => [r.job_id, { id: r.id, name: r.name, hue: { solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep }, cardBg: r.card_bg }]));
}

/** Work agreed with no money held on Pantara (the poster chose no hold): the two sides pay each other directly, so no hold row exists and
 *  the road above never sees it. Money still says what it is: both ticked and unpaid is owed or owing; taken or delivered is still running.
 *  Figures count by core/settled countsFor (a demo company's own rows are its own); the rest are listed and said as not counted. */
export async function offHold(companyId: string, limit = 12) {
  const rows = await db().selectFrom("jobs as j").innerJoin("companies as poster", "poster.id", "j.company_id").leftJoin("companies as holder", "holder.id", "j.holder_company_id")
    .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.company_id", "poster.name as poster_name", faceSql("poster.id").as("poster_face"), "holder.name as holder_name", faceSql("holder.id").as("holder_face"), countsForSql(companyId, "j").as("counts")])
    .where((eb) => eb.or([eb("j.company_id", "=", companyId), eb.and([eb("j.holder_company_id", "=", companyId), eb("j.state", "<>", "handed_back")])]))
    .where("j.state", "in", ["accepted", "delivered", "confirmed", "disputed"]).where("j.holder_company_id", "is not", null)
    .where(sql<boolean>`not exists (select 1 from holds h where h.job_id = j.id)`)
    .orderBy(sql`case j.state when 'confirmed' then 0 when 'delivered' then 1 else 2 end`).orderBy("j.price", "desc").orderBy("j.id").execute();
  const all = rows.map((r) => ({ ...r, price: BigInt(r.price), issued: r.company_id === companyId, counts: !!r.counts, other: (r.company_id === companyId ? r.holder_name : r.poster_name) ?? "a company", otherFace: r.company_id === companyId ? r.holder_face : r.poster_face }));
  const sum = (pick: (r: (typeof all)[number]) => boolean) => {
    const by: Record<string, bigint> = {}; let n = 0;
    for (const r of all) if (r.counts && pick(r)) { by[r.currency] = (by[r.currency] ?? 0n) + r.price; n++; }
    return { by, n };
  };
  return {
    rows: all.slice(0, limit), total: all.length,
    owing: sum((r) => r.issued && r.state === "confirmed"), owed: sum((r) => !r.issued && r.state === "confirmed"),
    running: sum((r) => r.state !== "confirmed"), uncounted: all.filter((r) => !r.counts).length,
  };
}
export type OffHold = Awaited<ReturnType<typeof offHold>>;

/** Whether the company's plan exports Money for its accounts (House; Plans "Data"). */
export async function accountingExport(companyId: string): Promise<boolean> {
  return (await planFor(db(), companyId)).features.accounting_export;
}

export type StatementLine = { at: Date; amount: bigint; currency: string; other: string; description: string; reference: string; fee: bigint };
/** Every settled payment in and out, for the company's accounts (Plans "Data", House): what it paid for a job (price and Pantara's fee
 *  together), what it was paid for one (its share), and a refund back; newest first. From the holds, the money's own record. */
export async function statementOf(companyId: string): Promise<StatementLine[]> {
  const rows = await db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id")
    .leftJoin("companies as payer", "payer.id", "h.payer_company_id").leftJoin("companies as payee", "payee.id", "h.payee_company_id")
    .select(["h.state", "h.amount", "h.currency", "h.fee_minor", "h.payee_minor", "h.released_at", "h.updated_at", "h.payer_company_id", "j.code", "j.title", "j.cancelled_by", "payer.name as payer_name", "payee.name as payee_name"])
    .where((eb) => eb.or([eb("h.payer_company_id", "=", companyId), eb("h.payee_company_id", "=", companyId)]))
    .where("h.state", "in", ["released", "split", "refunded"]).orderBy("h.updated_at", "desc").limit(5000).execute();
  return rows.flatMap((r): StatementLine[] => {
    const mine = r.payer_company_id === companyId, at = r.released_at ?? r.updated_at, fee = BigInt(r.fee_minor ?? 0);
    if (r.state === "refunded") return mine ? [{ at, amount: BigInt(r.amount), currency: r.currency, other: r.payee_name ?? "", description: `Refund: ${r.title}`, reference: r.code, fee: 0n }] : [];
    if (r.cancelled_by && r.state === "split") { // a cancelled job (Take-Rate §5.9): the buyer paid the fee kept; the worker got its half (review of #67)
      if (mine) return [{ at, amount: -(BigInt(r.payee_minor ?? 0) + fee), currency: r.currency, other: "Pantara", description: `Fee kept on cancelling ${r.title}${BigInt(r.payee_minor ?? 0) > 0n ? " (half to the holder)" : ""}`, reference: r.code, fee }];
      return BigInt(r.payee_minor ?? 0) > 0n ? [{ at, amount: BigInt(r.payee_minor ?? 0), currency: r.currency, other: r.payer_name ?? "", description: `Half of Pantara's fee: ${r.title} was cancelled`, reference: r.code, fee: 0n }] : [];
    }
    if (mine) return [{ at, amount: -BigInt(r.state === "split" ? BigInt(r.payee_minor ?? 0) + fee : BigInt(r.amount)), currency: r.currency, other: r.payee_name ?? "", description: `Paid for ${r.title} (includes Pantara's fee)`, reference: r.code, fee }];
    return [{ at, amount: BigInt(r.payee_minor ?? 0), currency: r.currency, other: r.payer_name ?? "", description: `Paid to you for ${r.title}`, reference: r.code, fee: 0n }];
  });
}


/** Whether this person may pay money in (Take-Rate §8): the funding forms on Money give way to the reason before the press (review of #68). */
export async function payerGate(personId: string): Promise<{ ok: true } | { ok: false; why: string }> {
  const { trustOf, NEED_IDENTITY } = await import("@/core/trust");
  return (await trustOf(db(), personId, null)).identityPassed ? { ok: true } : { ok: false, why: NEED_IDENTITY };
}
