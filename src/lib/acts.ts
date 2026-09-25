/* ─── ROUND 19 · S1 · THE VERB, AND IT IS COMPUTED IN ONE PLACE ──────────────

   ⛔ **HE ASKED FOR A PLACE WHERE YOU CAN *MANAGE AND SEE* A WHOLE PIECE OF
   WORK. ROUND EIGHTEEN BUILT THE SEEING AND NONE OF THE MANAGING.** Driven
   before a line was written: the Studio composition names the act component
   **0** times, the venture page names it **0** times, and the brick page names
   it **8** times. *So the acts exist and they all live on the SMALL object —
   the one job — and the page about the whole piece of work could be read and
   never touched.*

   ⛔ **NOTHING HERE IS INVENTED. Every act below is one `/brick` already
   settles**, with the same wording, the same `kind`, and the same place it is
   written to. *`BRIEF-19` S1: an act the record cannot settle is worse than no
   act — it is the "on your behalf" failure `THE-ORDER.md` §② ruled against in
   GEO. The test is that every act writes a row somebody could later dispute.*

   ⚑ **AND THE COUNTER-MEASUREMENT THAT NEARLY COST THE ROW ITS PREMISE, kept
   here so the next reader does not repeat it:** a grep for control TAGS scores
   `/work`, `/make` and `/clerk` at **0, 0 and 0** — and all three act. The acts
   live in imported client components. **The read is the IMPORT, never the tag.**

   ── WHY THIS FILE EXISTS RATHER THAN THE LOGIC SITTING IN TWO COMPONENTS ────

   ⛔ `ROUND-18`'s own finding, one level up: *the rail said 11, the page said 24
   and the hero said 17, because three files each had their own idea of what my
   work is.* **The Studio and the venture page are about to ask the same
   question — what can this person do here — and a second answer would be that
   fault again.** One function, two callers.                                  */


import { MEMBER_BY_HANDLE } from "./seed";
import { readiness } from "./blocks";
import type { Brick } from "./types";

const OPEN = ["settled", "verified", "expired", "returned"];
export const isLive = (b: Brick) => !OPEN.includes(b.state);

/** ⛔ AN ACT, AS `/brick` ALREADY SETTLES IT. `records` names the place the
 *  request is written — never a promise that something moved. `scripts/act.mjs`
 *  fails the build for a control that declares neither. */
export interface Act {
  /** stable id, keyed to what the act IS — never to where it sits in a list.
   *  CLAUDE.md §①'s third form of the re-roll landmine. */
  id: "tick" | "declare" | "handback" | "rescope" | "take";
  label: string;
  /** the question a `decides` act asks before it commits */
  ask: string;
  done: string;
  records: string;
  /** the jobs this act applies to, in the order they became actionable */
  bricks: Brick[];
  /** ⛔ ROUND 23 · G6 · AND THE JOBS ONE PRESS ACTUALLY MOVES, WHICH IS NOT
   *  ALWAYS ALL OF THEM. *Round nineteen wrote these labels and two of the five
   *  are singular on purpose: "Take **one** of the 3 that are open", "Hand back
   *  **one** of the 3 you hold" — because taking three jobs at once is not a
   *  thing a member means to do, and handing three back certainly is not.*
   *  **Round fifteen's rule is THE CONSEQUENCE IS THE LABEL, and until the
   *  panel could write, the label and the consequence could not disagree.**
   *  ⛑ *Driven the day it could: `npm run studio` pressed "Take one of the 3"
   *  and the band went `untaken 4→1 · in hand 1→4`.* A member picks WHICH on
   *  the job's own page, which is what the list of doors under the control is
   *  for — `Acts.tsx` says so, and S1 decided it. */
  moves: Brick[];
  /** ⛔ THE ORDER IS THE CONSEQUENCE, NOT THE COUNT. An act that CLOSES
   *  something outranks one that starts something, whatever the counts are —
   *  a single job waiting on your tick is more urgent than nine you could take. */
  weight: number;
}

/** ⛔ every act is gated on the member's OWN relationship to the job, which is
 *  the same gate `/brick` uses: `mine`, `issuedByMe`, or neither. */
export function actsOn(bricks: Brick[], me: string): Act[] {
  const live = bricks.filter(isLive);
  const mine = live.filter((b) => b.holder === me);
  const issued = live.filter((b) => b.issuer === me);

  const out: Act[] = [];

  /* ① THE SECOND TICK. It closes the job and releases the money, so it is the
     most consequential thing anybody can do from this page. */
  const toTick = issued.filter((b) => b.state === "delivered" && !b.approvals.issuer);
  if (toTick.length) out.push({
    id: "tick", weight: 4, bricks: toTick, moves: toTick,
    label: toTick.length === 1 ? "Tick the job that is waiting on you" : `Tick the ${toTick.length} jobs waiting on you`,
    ask: "This says the work does what was agreed. It is the second tick, it closes the job, and it is the row that writes their standing.",
    done: "Ticked — the job is closed and the money releases",
    records: "each job's record — it closes when they tick it too",
  });

  /* ② YOUR OWN TICK. It releases nothing on its own, which is why it is below
     the one that does. */
  const toDeclare = mine.filter((b) => b.state === "held" && !b.approvals.holder);
  if (toDeclare.length) out.push({
    id: "declare", weight: 3, bricks: toDeclare, moves: toDeclare,
    label: `Declare ${toDeclare.length} ${toDeclare.length === 1 ? "job" : "jobs"} done`,
    ask: "This is your tick. It says the work was handed over as agreed. It releases nothing on its own — the job closes when the issuer ticks it too.",
    done: "Ticked — waiting on the issuer",
    records: "each job's record",
  });

  /* ③ NOBODY TOOK IT. `/brick` offers this to the issuer of an open job with no
     holder, and a project is where you would actually notice it. */
  const toRescope = issued.filter((b) => b.state === "open" && !b.holder);
  if (toRescope.length) out.push({
    id: "rescope", weight: 2, bricks: toRescope, moves: toRescope,
    label: toRescope.length === 1 ? "Re-scope the one nobody has taken" : `Re-scope the ${toRescope.length} nobody has taken`,
    ask: "Nobody inside the room took it. Re-scoping widens the audience and the job carries its history with it.",
    done: "Re-scoped — it is visible to the whole market",
    records: "each job's record, for the holder to accept or refuse",
  });

  /* ④ HAND BACK. Always available on work you hold, and never a primary — it
     is the act you reach for when something has gone wrong. */
  if (mine.length) out.push({
    id: "handback", weight: 1, bricks: mine, moves: mine.slice(0, 1),
    label: `Hand back ${mine.length === 1 ? "the job you hold" : `one of the ${mine.length} you hold`}`,
    ask: "The job returns to the Market carrying its history, and the hold is released. Your record keeps the row.",
    done: "Handed back — it is on the Market again",
    records: "each job's record",
  });

  /* ⑤ TAKE ONE. The outsider's act, and the one the block page already had. */
  /* ⛔ ROUND 36 · N4 · AND NOT ONE THE ACT WILL REFUSE. *Until this round
     `takeJob` had no dependency clause, so offering a waiting job was merely
     optimistic; now the act refuses it, and a control that leads to a refusal
     is the lying control `npm run act`'s rule 18 was written about — it runs,
     it re-renders, and it writes a sentence about a world that did not change.*
     ⚑ **`readiness` is the act's own definition, read here rather than
     re-stated** — the Studio counting one number and the record enforcing
     another is how "Take one of the 3 that are open" comes to mean two. */
  const toTake = live.filter((b) => b.state === "open" && !b.holder && b.issuer !== me
    && readiness(b).state !== "waiting");
  if (toTake.length) out.push({
    id: "take", weight: 0, bricks: toTake, moves: toTake.slice(0, 1),
    label: toTake.length === 1 ? "Take the one job that is open" : `Take one of the ${toTake.length} that are open`,
    ask: "Taking one commits you to its criteria and its date. It holds the money and starts the clock, in one transaction.",
    done: "Taken — the money is held and the clock is running",
    records: "the job's record, for the issuer's one decision",
  });

  return out.sort((a, z) => z.weight - a.weight);
}

/* ─── ⛔ AND THE HALF EVERY REFERENCE GETS WRONG ─────────────────────────────

   `BRIEF-19` S1: *a piece of work with genuinely nothing you can do SAYS SO,
   AND SAYS WHO IT IS WAITING ON, rather than showing a disabled control or
   nothing at all.*

   ⚑ **THE REFERENCE THAT TAUGHT ME THIS IS THE ONE I REFUSED.** Navan's
   approvals queue — refero screen `56b931e7-b466-42c2-97ca-75fb191c1749`,
   opened — puts a centred card in an empty column reading *"There are no
   requests for approval. When a traveler requests approval it will show up
   here."* **That is a sentence about the SOFTWARE.** It tells you the mechanism
   and says nothing about the situation, and a member who wants to know why
   their project is not moving learns nothing from it.

   ⛔ **SO THE COMPOSITION IS TAKEN AND THE COPY IS REFUSED, which is §④ exactly:
   this names the PEOPLE.** Three jobs in hand with Ines, two waiting on a date
   — that is an answer. "It will show up here" is not.                        */

export interface Waiting {
  handle: string;
  name: string;
  /** what they are holding up, counted */
  n: number;
  /** why — the state that puts the ball in their court */
  why: string;
}

export function waitingOn(bricks: Brick[], me: string): Waiting[] {
  const by = new Map<string, { n: number; why: Set<string> }>();
  const put = (h: string, why: string) => {
    const r = by.get(h) ?? { n: 0, why: new Set<string>() };
    r.n++; r.why.add(why); by.set(h, r);
  };
  for (const b of bricks.filter(isLive)) {
    /* ⛔ WHOSE MOVE IS IT. This is the same question `/brick` answers with its
       act gate, asked from the other side: if an act is available to somebody,
       it is that somebody the work is waiting on. */
    if (b.state === "delivered" && !b.approvals.issuer) put(b.issuer, "to tick work that has been delivered");
    else if (b.state === "held" && b.holder) put(b.holder, "to finish work they are holding");
    else if (b.state === "open" && !b.holder) put(b.issuer, "for somebody to take a job nobody has taken");
  }
  by.delete(me);
  return [...by.entries()]
    .map(([handle, r]) => ({
      handle,
      name: MEMBER_BY_HANDLE[handle]?.name ?? handle,
      n: r.n,
      why: [...r.why][0],
    }))
    .sort((a, z) => z.n - a.n);
}

/** ⛔ THE ONE ACT A HERO CARRIES, or null. The same sort, so the hero and the
 *  panel can never disagree about which act is the consequential one. */
export const firstAct = (bricks: Brick[], me: string): Act | null => actsOn(bricks, me)[0] ?? null;
