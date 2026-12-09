// "Coming to you" on Money (Kirill, call of 2026-11-26, 36:56: "You need to understand what you're getting paid, when you're getting paid,
// when it lands"): every amount on its way to this company, soonest first, each with when it lands in plain words, and one bar that splits
// the total by how close it is. Only what the rows say: a hold's state, its job's state and deadline, whose tick is missing, a payout's
// state. Money paid outside Pantara and holds the buyer has not paid in yet are listed, never added to the total. 2026-11-28: a row leads
// with its title, when it lands and from whom on one quiet line under it (brand when it waits on you), its stage as a small key.
// 2026-12-03: the stage is said as a chip on a tint of its colour, the key under the bar likewise; no coloured square before a label (the
// user's rule: no status dots).
import { fmt, RELEASE_CONFIRM_WITHIN } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import type { HoldRow } from "../../queries";
import { paidPick } from "../HoldList";
import { ComingBook, type ComingStage, type ComingLine } from "./ComingBook";

/** How close a payment is, soonest first; the bar and the list keep this order. */
export const STAGES = [
  { key: "ready", name: "Ready now", color: "var(--color-verified)", ink: "var(--color-verified-deep)" },
  { key: "bank", name: "On its way to your bank", color: "var(--color-d-it)", ink: "var(--color-d-it-deep)" },
  { key: "confirming", name: "Being confirmed", color: "var(--color-d-in)", ink: "var(--color-d-in-deep)" },
  { key: "tick", name: "Waiting on a tick", color: "var(--color-gold)", ink: "var(--color-gold-ink)" },
  { key: "work", name: "Work in progress", color: "var(--color-brand)", ink: "var(--color-brand-ink)" },
  { key: "dispute", name: "In a dispute", color: "var(--color-disputed)", ink: "var(--color-disputed-deep)" },
] as const;
export type Stage = (typeof STAGES)[number]["key"] | "unpaid" | "outside";

export type ComingRow = { key: string; stage: Stage; title: string; href: string | null; who: { name: string; face: string | null } | null; when: string; mine: boolean; amount: bigint | null; currency: string };

const LIST = 8;

function heldFor(h: HoldRow, tz: Fmt | string): Pick<ComingRow, "stage" | "when" | "mine"> {
  const them = h.payer_name ?? "the buyer";
  if (h.state === "frozen" || h.job_state === "disputed") return { stage: "dispute", when: "When the dispute is decided", mine: false };
  if (h.job_state === "confirmed") return { stage: "confirming", when: "Both ticked, being released", mine: false };
  if (h.job_state === "delivered") {
    const ticked = h.ticked_by ?? [];
    if (h.payee_company_id && !ticked.includes(h.payee_company_id)) return { stage: "tick", when: "When you confirm delivery", mine: true };
    return { stage: "tick", when: `When ${them} ticks it done`, mine: false };
  }
  return { stage: "work", when: h.deadline ? `After you deliver, due ${fmtDate(h.deadline, tz)}` : "After you deliver and both tick", mine: false };
}

/** Every row coming to this company, soonest first. The board's lists hold the newest MONEY_LIST of each; `more` counts the rest. */
export function comingOf(d: MoneyBoard, s: MoneyStates, tz: Fmt | string) {
  const rows: ComingRow[] = [];
  for (const [currency, minor] of Object.entries(d.available)) if (minor > 0n) rows.push({ key: `bal-${currency}`, stage: "ready", title: "Your Pantara balance", href: "/money?tab=payouts#tabs", who: null, when: "Ready to pay out to your bank", mine: true, amount: minor, currency });
  for (const p of d.payouts) if (p.state === "requested" || p.state === "sent") rows.push({ key: `po-${p.id}`, stage: "bank", title: `Payout to ${p.label}`, href: "/money?tab=payouts#tabs", who: null, when: p.state === "sent" ? `Sent ${fmtDate(p.created_at, tz)}, reaching your bank` : `Asked for ${fmtDate(p.created_at, tz)}, being sent`, mine: false, amount: p.amount, currency: p.currency });
  for (const h of d.beingSent) if (!h.iAmPayer) rows.push({ key: h.id, stage: "confirming", title: h.title, href: `/jobs/${h.code}`, who: { name: h.payer_name, face: h.payer_face }, when: `Released, in your balance ${RELEASE_CONFIRM_WITHIN}`, mine: false, amount: paidPick(h), currency: h.currency });
  for (const h of d.heldForYouNow) rows.push({ key: h.id, title: h.title, href: `/jobs/${h.code}`, who: { name: h.payer_name, face: h.payer_face }, amount: h.priceMinor, currency: h.currency, ...heldFor(h, tz) });
  const order = (r: ComingRow) => { const i = STAGES.findIndex((x) => x.key === r.stage); return i < 0 ? 99 : i; };
  rows.sort((a, b) => order(a) - order(b));
  // listed after the rest and never added to the total: the buyer has not paid in, or it is paid outside Pantara
  for (const c of s.carried) rows.push({ key: `c-${c.job_id}`, stage: c.kind === "unfunded" ? "unpaid" : "outside", title: c.title, href: `/jobs/${c.code}`, who: null,
    when: c.kind === "unfunded" ? "Not paid in yet by the buyer" : "Paid to you directly, outside Pantara", mine: false, amount: c.kind === "outside" ? c.amount : null, currency: c.currency });
  // totals over every hold, not the capped lists: held for your work and being released are the board's SQL sums
  const total: Record<string, bigint> = {};
  const add = (c: string, v: bigint) => { total[c] = (total[c] ?? 0n) + v; };
  for (const r of rows) if (r.amount !== null && (r.stage === "ready" || r.stage === "bank")) add(r.currency, r.amount);
  for (const [c, v] of Object.entries(d.direction.heldForYouNow)) add(c, v);
  for (const [c, v] of Object.entries(d.direction.sendingToYou)) add(c, v);
  // by stage, in the lead currency: from the rows when the lists are whole; a capped list's remainder is said as held, its stage unread
  const lead = d.lead?.currency ?? Object.keys(total)[0] ?? "GBP";
  const by = new Map<string, bigint>();
  for (const r of rows) if (r.amount !== null && r.currency === lead && r.stage !== "unpaid" && r.stage !== "outside") by.set(r.stage, (by.get(r.stage) ?? 0n) + r.amount);
  const shownHeld = d.heldForYouNow.filter((h) => h.currency === lead).reduce((t, h) => t + h.priceMinor, 0n);
  const restHeld = (d.direction.heldForYouNow[lead] ?? 0n) - shownHeld;
  if (restHeld > 0n) by.set("work", (by.get("work") ?? 0n) + restHeld);
  const more = Math.max(0, d.n.heldForYouNow - d.heldForYouNow.length);
  return { rows, total, lead, by, more };
}

/** Coming to you: the rows and the bar by how close each is, read into plain words for the card that draws them (ComingBook, in the
 *  browser, so a stage can be pressed to keep only its rows). */
export function Coming({ d, s, tz }: { d: MoneyBoard; s: MoneyStates; tz: Fmt | string }) {
  const c = comingOf(d, s, tz);
  const all = [...c.by.values()].reduce((t, v) => t + v, 0n);
  const on = STAGES.filter((x) => (c.by.get(x.key) ?? 0n) > 0n);
  const stages: ComingStage[] = all > 0n ? on.map((x) => ({ key: x.key, name: x.name, color: x.color, ink: x.ink, amount: fmt(c.by.get(x.key)!, c.lead), share: Number(((c.by.get(x.key) ?? 0n) * 10000n) / all) / 10000 })) : [];
  const rows: ComingLine[] = c.rows.slice(0, LIST).map((r) => ({
    key: r.key, stage: r.stage, title: r.title, href: r.href, who: r.who, when: r.when, mine: r.mine,
    amount: r.amount !== null ? fmt(r.amount, r.currency) : null,
    tile: r.stage === "ready" ? "mark" : r.stage === "bank" ? "bank" : r.who ? "name" : "job",
  }));
  const said = `${fmt(all, c.lead)} by when it lands: ${on.map((x) => `${x.name} ${fmt(c.by.get(x.key)!, c.lead)}`).join(", ")}`;
  return <ComingBook stages={stages} rows={rows} said={said} more={c.rows.length > LIST || c.more > 0 ? { href: "/money?list=heldForYouNow#held-for-you", n: d.n.heldForYouNow } : null} />;
}
