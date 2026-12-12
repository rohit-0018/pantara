// The Market's sentences that are worked out from a row or a count, kept apart from the components that print them.
import { fmt } from "@/core/money";

/** The description less what the title already said (and, on a demo row, less the line the demo mark already says): null when nothing is left. */
export function briefOf(title: string, description: string | null, demo = false) {
  if (!description) return null;
  let d = description.trim();
  const t = title.trim().replace(/[.!?]+$/, "");
  if (d.toLowerCase().startsWith(t.toLowerCase())) d = d.slice(t.length).replace(/^[\s.:;,–—-]+/, "");
  if (demo) d = d.replace(/^Demonstration row\.?\s*/i, "");
  d = d.trim();
  return d.length > 2 ? d : null;
}

/** At most `max` words of a text, with an ellipsis when any were cut: a post's caption stays a caption. */
export function wordsUpTo(text: string, max = 100) {
  const words = text.trim().split(/\s+/);
  return words.length <= max ? text.trim() : `${words.slice(0, max).join(" ").replace(/[\s.,;:!?]+$/, "")}…`;
}

/** A job's price against what its field settles at in the same currency: "£200 above typical", "£300 below typical", or "Around typical"
 *  within 5% either way. Nothing when there is no typical price yet (under three settled jobs, or another currency): a card says nothing
 *  rather than a guess. `title` names the typical price and what it is read from, for the hover. */
export function vsTypical(price: bigint, currency: string, t: { p50: bigint | null; currency: string; thin: boolean; n: number } | undefined) {
  if (!t || t.thin || t.p50 === null || t.p50 <= 0n || t.currency !== currency) return null;
  const diff = price - t.p50; const abs = diff < 0n ? -diff : diff;
  const title = `Typical ${fmt(t.p50, currency)}, the middle of ${t.n} settled jobs in this field`;
  if (abs * 20n <= t.p50) return { text: "Around typical", title };
  return { text: `${fmt(abs, currency)} ${diff > 0n ? "above" : "below"} typical`, title };
}

/** Whether a hold's money was really paid in, for a reader who may see it; the bank taking it back undoes it (QA 2026-12-12 #29). */
export const paidInOf = (h: { state: string; charged_back?: boolean | null } | null, shown: boolean) => h && shown ? !h.charged_back && ["held", "frozen", "released", "split", "refunded"].includes(h.state) : undefined;

/** How a job pays, said on its card: when the money is held (or that it is paid outside Pantara), how much comes up front, and that a
 *  project's step is paid as its own milestone. Read from the job's payment terms; an unknown hold reads as the default, on accept.
 *  `paidIn`: whether the money of a job held from posting is really there. False when the payer never paid or the bank took it back:
 *  "Prepaid" on such a job told a worker the money was safe when there was none (live check 2026-12-11). Unknown to this reader (a taken
 *  job read by anyone but its two sides, a card that is not open): the terms only, never "Prepaid" (tester 2026-12-12 #1). */
export function paysWords(terms: unknown, milestone = false, paidIn?: boolean) {
  const t = (terms ?? {}) as { hold?: string; upfrontPct?: number };
  const hold = t.hold === "on_post" ? (paidIn === false ? "Not paid in yet" : paidIn ? "Prepaid, held from posting" : "Held from posting") : t.hold === "none" ? "Paid outside Pantara" : "Held when taken";
  const up = Number(t.upfrontPct ?? 0);
  return [milestone ? "Milestone payment" : null, hold, up > 0 && t.hold !== "none" ? `${up}% up front` : null].filter(Boolean).join(" · ");
}

/** The word across a locked card: a job nobody can take any more, by where it stands. */
export const LOCKED: Record<string, string> = { accepted: "Taken", delivered: "Delivered", confirmed: "Confirmed", paid: "Paid", disputed: "In dispute", expired: "Expired", withdrawn: "Withdrawn", cancelled: "Cancelled" };

/** A reading's head (prototype · LENSES question and fact): its one figure, what the figure is, and the rule that fills it. `taken` is
 *  what the re-cut jobs took off their price, formatted, when any did. */
export function lensWords(lens: "fits" | "recut" | "quiet" | "soon" | "hot" | "funded", n: number, taken: string | null): { figure: string; label: string; fact: string } {
  const jobs = n === 1 ? "job" : "jobs";
  if (lens === "fits") return { figure: String(n), label: `open ${jobs} in your fields`, fact: "Open jobs in the fields your company has worked in, as its profile says, less its own. Under each in the shelf, what on your record it fits." };
  if (lens === "recut") return taken
    ? { figure: taken, label: `taken off these ${n} ${jobs}`, fact: "Posted again after nobody took them. Where the price came down, the card says what it was before." }
    : { figure: String(n), label: `${jobs} posted again`, fact: "Posted again after nobody took them. None of these was cut in price." };
  if (lens === "funded") return { figure: String(n), label: `funded ${jobs}`, fact: "The poster paid the whole job in and Pantara holds it, so the money is there before you start. It is released when you both confirm the work." };
  if (lens === "hot") return { figure: String(n), label: `${jobs} hot right now`, fact: "Opened or saved by at least two other companies in the last two days." };
  if (lens === "quiet") return { figure: String(n), label: `${jobs} nobody has opened`, fact: "Opened by nobody but the company that posted them. The first to read one reads it alone." };
  return { figure: String(n), label: `${jobs} due within 7 days`, fact: "Open, and due within the week: the soonest first is the order to read them in." };
}
