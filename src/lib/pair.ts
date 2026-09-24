import { BRICKS, MEMBER_BY_HANDLE } from "./seed";
import { REQUESTS, THREADS } from "./content";
import { totalGbp } from "./fmt";
import type { Brick, RequestRow, Thread } from "./types";

/* ⛔ ROUND THREE N7 / INV-2 · THE PAIR.
   Measured on the Inbox: Lucía Fernández-Ortiz is the counterparty on two of
   the seven request cards — a hand-on and a verification — and they render
   200px apart in different pastel grounds with no relation drawn between them.
   Across the whole product nothing answers "WHAT IS OPEN BETWEEN ME AND THIS
   PERSON?", which is the only question a both-parties-tick market is actually
   about. A list of unread messages is not that. A ledger of loops, each with
   its clock and its money, is.

   No new data: REQUESTS, THREADS and BRICKS, filtered to two handles. The
   arithmetic that matters is the last part — who is waiting on whom — and it
   is derived from `approvals`, which already carries both ticks separately. */

export type PairSide = { n: number; gbp: number; what: string[] };

export function pairWith(them: string, me: string) {
  const both = (a?: string | null, b?: string | null) =>
    (a === me && b === them) || (a === them && b === me);

  const jobs = BRICKS.filter((b) => both(b.issuer, b.holder))
    .sort((a, z) => (z.settledAt ?? z.deadline) - (a.settledAt ?? a.deadline));

  const reqs = REQUESTS.filter((r) => both(r.from, r.to) && r.state === "open")
    .sort((a, z) => z.at - a.at);

  const threads = THREADS.filter((t) =>
    t.kind === "direct" && t.members.includes(me) && t.members.includes(them))
    .sort((a, z) => (z.messages.at(-1)?.at ?? 0) - (a.messages.at(-1)?.at ?? 0));

  const live = jobs.filter((b) => !["settled", "expired", "returned"].includes(b.state));

  /* ⛔ WHO IS WAITING ON WHOM. A tick is half a close and the two halves are
     stored separately, so this is readable exactly: a delivered job whose
     ISSUER has not ticked is the issuer's move, and one whose HOLDER has not
     is the holder's. An open request is the recipient's move. Nothing here is
     a guess. */
  const owedByThem: PairSide = { n: 0, gbp: 0, what: [] };
  const owedByYou: PairSide = { n: 0, gbp: 0, what: [] };

  for (const b of live) {
    const v = totalGbp(b.consideration);
    if (b.state === "delivered") {
      const waitingOn = b.approvals.issuer === undefined ? b.issuer : b.holder;
      const side = waitingOn === me ? owedByYou : owedByThem;
      side.n++; side.gbp += v; side.what.push(`a tick on ${b.code}`);
    } else if (b.state === "verified") {
      /* both ticked — the escrow is the issuer's to release */
      const side = b.issuer === me ? owedByYou : owedByThem;
      side.n++; side.gbp += v; side.what.push(`the money on ${b.code}`);
    } else if (b.state === "held" && b.holder) {
      const side = b.holder === me ? owedByYou : owedByThem;
      side.n++; side.gbp += v; side.what.push(`the work on ${b.code}`);
    }
  }
  for (const r of reqs) {
    const side = r.to === me ? owedByYou : owedByThem;
    const v = r.brick ? totalGbp(BRICKS.find((b) => b.code === r.brick)?.consideration ?? []) : 0;
    side.n++; side.gbp += v; side.what.push(`an answer on ${r.subject}`);
  }

  const closed = jobs.filter((b) => ["settled", "verified"].includes(b.state));
  return {
    them, name: MEMBER_BY_HANDLE[them]?.name ?? them,
    jobs, reqs, threads, live, closed,
    owedByThem, owedByYou,
    settled: closed.reduce((t, b) => t + totalGbp(b.consideration), 0),
    /* the balance, scoped to two people: the same reading the whole tab gives,
       for one relationship */
    balance: owedByThem.gbp - owedByYou.gbp,
  };
}

/** Everybody this member has an OPEN loop with, biggest first. */
export function openPairs(me: string): { handle: string; n: number; gbp: number }[] {
  const by = new Map<string, { n: number; gbp: number }>();
  const add = (h: string, gbp: number) => {
    const x = by.get(h) ?? { n: 0, gbp: 0 };
    x.n++; x.gbp += gbp; by.set(h, x);
  };
  for (const b of BRICKS) {
    if (["settled", "expired", "returned", "open"].includes(b.state)) continue;
    const other = b.issuer === me ? b.holder : b.holder === me ? b.issuer : null;
    if (other && other !== me) add(other, totalGbp(b.consideration));
  }
  for (const r of REQUESTS) {
    if (r.state !== "open") continue;
    const other = r.from === me ? r.to : r.to === me ? r.from : null;
    if (other && other !== me) add(other, r.brick ? totalGbp(BRICKS.find((b) => b.code === r.brick)?.consideration ?? []) : 0);
  }
  return [...by].map(([handle, x]) => ({ handle, ...x })).sort((a, z) => z.gbp - a.gbp || z.n - a.n);
}
