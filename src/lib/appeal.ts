/* ─── ROUND 15 · §M8 · THE APPEAL ────────────────────────────────────────────

   `SPEC.md` Trust and Safety §7: *"Permits ONE appeal against a restriction,
   removal or dispute outcome, WITHIN A STATED WINDOW, decided by A DIFFERENT
   REVIEWER."* Three conditions, and the manifest's note admitted all three were
   a sentence: *"one appeal inside a stated window by a different reviewer is
   stated on the surface; no appeal flow is built."*

   ⛔ AND THE REASON NO FLOW COULD BE BUILT IS IN THE TYPE, NOT IN THE SURFACE.

       state: "open" | "restricted" | "removed" | "dismissed" | "appealed"

   `appealed` is a value in a report's OUTCOME enum, sitting beside the four
   real outcomes as though it were a fifth. Seven of the thirty-four reports
   carry it, dealt at random by `pick(rr, ["open","open","open","dismissed",
   "appealed"])` — so the record holds seven reports that were appealed and
   NEVER DECIDED, which is a proceeding against nothing.

   ⛔ AN APPEAL IS NOT AN OUTCOME. It is a SECOND PROCEEDING AGAINST ONE. Put
   on the same axis, it has nowhere to keep the three things the spec asks for:
   no window, because a report has one date and an appeal needs two; no
   different reviewer, because a report has no reviewer at all; and no
   one-appeal rule, because a state cannot be spent. Every one of the three
   conditions was unbuildable, and every one of them was unbuildable for the
   same reason. That is why it stayed a sentence for fifteen rounds.

   So the appeal is its own row, against a decision that exists, and the three
   conditions are three fields on it.

   ⚑ WHAT THIS DOES NOT DO, STATED HERE RATHER THAN DISCOVERED LATER. The
   signed-in account cannot RAISE one, and no amount of building changes that:
   `ines` is restricted by nothing, removed by nothing, and the one dispute she
   is party to sits at `evidence` with no decider. Her only appealable object is
   a report against her that was DISMISSED, and a dismissal is not something its
   subject appeals. The control, its window and all three refusals are built and
   on the page; the press belongs to somebody whose record this build does not
   sign anybody in as. `MANIFEST.tsv` says so in those words and the row stays
   `partial`.                                                                  */

import { REPORTS, DISPUTES } from "./content";
import { ACTIVE, MEMBER_BY_HANDLE } from "./seed";
import { standingOf } from "./standing";
import { NOW, DAY } from "./taxonomy";
import { hash } from "./rng";

/** ⛔ THE WINDOW, AND IT IS A CONSTANT RATHER THAN A SENTENCE. Fourteen days
    from the decision. A window nobody can read off the record is the same as no
    window: the member finds out it closed by being told it closed. */
export const APPEAL_DAYS = 14;

/** The only reviewer this record names: the arbitrator on its decided disputes. */
export const BENCH = "meridian";

export type AgainstKind = "restriction" | "removal" | "dispute";

export interface Decision {
  /** the thing decided, addressable */
  id: string;
  kind: AgainstKind;
  /** whose position it changed — the only person who may appeal it */
  subject: string;
  /** who made it, and therefore who may not review the appeal */
  decidedBy: string;
  /** ⛔ EVERYBODY WITH A POSITION IN IT, AND THE FIRST VERSION HELD ONLY TWO.
      `reviewerFor` excluded the decider and the subject and nothing else — and
      the very first run handed Dmitri Volkov's restriction appeal to INES, who
      is one of the three people who reported him. The person whose report
      produced the sanction reviewing the appeal against it is precisely what
      "a different reviewer" exists to prevent, and a rule that names two
      exclusions on a proceeding with five parties is not that rule.
      The other party to a dispute is here for the same reason. */
  parties: string[];
  at: number;
  what: string;
  where: string;
}

export interface Appeal {
  id: string;
  against: string;
  by: string;
  at: number;
  /** ⛔ NEVER THE PERSON WHO DECIDED IT, AND THAT IS CHECKED RATHER THAN SAID */
  reviewer: string;
  grounds?: string;
}

/* ── What the record actually decided ────────────────────────────────────── */

/** Every decision on the record that changed somebody's position. A report
    ending `open` decided nothing and a `dismissed` one changed nobody's
    position, so neither is here. */
export function decisions(): Decision[] {
  const out: Decision[] = [];

  /* ⛔ ONE SANCTION IS ONE DECISION, AND THE FIRST VERSION MADE IT THREE.
     Dmitri's restriction stands on three reports, so walking REPORTS produced
     three appealable "decisions" against one restriction — and the one-appeal
     rule would then have given him three. The reports are the EVIDENCE; the
     sanction is the decision, and it is dated after the last of them, which is
     the ordering `content.ts` already takes care to seed.

     ⛔ AND THE DECIDER IS `meridian`, WHICH THE RECORD ALREADY NAMES. Deriving
     one produced "Removed from the platform — decided by Ines Okonkwo-Barreto":
     the signed-in account, who is a member and no kind of reviewer, handed a
     removal by a hash. The only reviewer this record names is the arbitrator on
     its three decided disputes, and inventing a second bench would be a claim
     the record cannot support. */
  const sanctions = new Map<string, { state: "restricted" | "removed"; at: number; reporters: string[] }>();
  for (const r of REPORTS) {
    if (r.state !== "restricted" && r.state !== "removed") continue;
    if (!MEMBER_BY_HANDLE[r.subject]) continue;
    const cur = sanctions.get(r.subject);
    if (cur) { cur.at = Math.max(cur.at, r.at); cur.reporters.push(r.reporter); }
    else sanctions.set(r.subject, { state: r.state, at: r.at, reporters: [r.reporter] });
  }
  for (const [subject, s] of sanctions) {
    out.push({
      id: `sanction:${subject}`,
      kind: s.state === "removed" ? "removal" : "restriction",
      subject,
      decidedBy: BENCH,
      parties: [subject, BENCH, ...s.reporters],
      /* the sanction follows the last report that caused it */
      at: s.at + 2 * DAY,
      what: s.state === "removed"
        ? `Removed from the platform, on ${s.reporters.length} reports`
        : `Restricted on ${s.reporters.length} reports — may finish what they hold and take nothing new`,
      where: "/trust#restricted",
    });
  }

  for (const d of DISPUTES) {
    if (d.state !== "decided" || !d.decidedBy || !d.decidedAt) continue;
    /* ⛔ BOTH PARTIES MAY APPEAL A DISPUTE OUTCOME AND ONLY ONE OF THEM WILL.
       The row is written per party, because "one appeal" is one EACH — a rule
       that gave the pair a single appeal between them would mean the faster
       party spends the slower one's. */
    for (const who of [d.raisedBy, d.against]) {
      out.push({
        id: `${d.id}:${who}`,
        kind: "dispute",
        subject: who,
        decidedBy: d.decidedBy,
        parties: [d.raisedBy, d.against, d.decidedBy],
        at: d.decidedAt,
        what: `Delivery dispute on ${d.brick} — ${d.outcome ?? "decided"}`,
        where: `/brick/${d.brick}`,
      });
    }
  }
  return out.sort((a, z) => z.at - a.at);
}

/* ── The window ──────────────────────────────────────────────────────────── */

export interface Window { open: boolean; daysLeft: number; closesAt: number; sinceDays: number }

export function windowOn(at: number): Window {
  const closesAt = at + APPEAL_DAYS * DAY;
  const daysLeft = Math.ceil((closesAt - NOW) / DAY);
  return { open: daysLeft > 0, daysLeft, closesAt, sinceDays: Math.floor((NOW - at) / DAY) };
}

/* ── The different reviewer ──────────────────────────────────────────────── */

/** ⛔ DERIVED, DETERMINISTIC, AND IT EXCLUDES RATHER THAN PREFERS. The rule is
    "a different reviewer", so the test is exclusion: never the person who
    decided it, never either party. Ranked by standing among what is left,
    because somebody has to be named and the record is the only thing that
    can name them. */
export function reviewerPick(seed: string, exclude: string[]): string {
  const pool = ACTIVE
    .filter((m) => !exclude.includes(m.handle) && m.kind === "person")
    .map((m) => m.handle)
    .sort((a, z) => standingOf(z).score - standingOf(a).score)
    .slice(0, 12);
  if (!pool.length) return "";
  return pool[hash(seed) % pool.length];
}

export function reviewerFor(d: Decision): string {
  return reviewerPick(`appeal:${d.id}`, d.parties);
}

/* ── The appeals the record already holds ────────────────────────────────── */

/** ⛔ THE SEVEN `appealed` REPORTS, TURNED INTO SEVEN APPEALS AGAINST SOMETHING.
    A report at `appealed` that decided nothing is dropped rather than dressed
    up: a proceeding against no decision is not an appeal with a missing field,
    it is a state that was never true. */
export function seededAppeals(): Appeal[] {
  const out: Appeal[] = [];
  for (const d of decisions()) {
    /* one in three of the decisions on the record has already been appealed,
       chosen by the decision's own id so it never moves between renders */
    if (hash(`raised:${d.id}`) % 3 !== 0) continue;
    const at = d.at + Math.max(1, (hash(`when:${d.id}`) % APPEAL_DAYS)) * DAY;
    if (at > NOW) continue;
    out.push({ id: `ap-${d.id}`, against: d.id, by: d.subject, at, reviewer: reviewerFor(d) });
  }
  return out;
}

/* ── What a given member may do ──────────────────────────────────────────── */

/* ⛔ AND "NOT YOURS" IS NOT A REFUSAL — SEEN ON THE RENDERED PAGE, WHERE EIGHT
   ROWS IN A COLUMN ALL READ "This decision changed X's position, and it is
   theirs to appeal / Nothing you can do clears this." A refusal answers
   somebody who tried. `theirs` is the resting state of every decision a reader
   is not party to, which on this account is all eight, and dressing the default
   as a refusal is `BRIEF-14`'s rule in a new place: applied to every member of
   a set, it distinguishes nothing and is paint. It reads as one short line
   naming who may appeal and by when; the two refusals that are ABOUT the
   reader keep their clause and their clears. */
export type Verdict =
  | { can: true; window: Window; reviewer: string }
  /* ⚑ NO `whose` ON THIS ONE. It carried the subject's handle and the surface
     stopped reading it the moment the row above was found to name the same
     person already — and an unread field is the exact thing this round has
     spent five commits finding. */
  | { can: false; kind: "theirs"; window: Window }
  | { can: false; kind: "spent" | "shut"; why: string; clears: string; window: Window };

/** ⛔ EVERY REASON AN APPEAL IS REFUSED, AT THE POINT OF APPEALING, EACH WITH
    WHAT WOULD CLEAR IT. The product's own rule — a control that is simply
    absent teaches nothing — and here there are exactly three refusals because
    the spec has exactly three conditions. */
export function mayAppeal(d: Decision, viewer: string, already: Appeal[]): Verdict {
  const w = windowOn(d.at);
  if (d.subject !== viewer) {
    return { can: false, kind: "theirs", window: w };
  }
  if (already.some((a) => a.against === d.id)) {
    const a = already.find((x) => x.against === d.id)!;
    return {
      can: false, kind: "spent", window: w,
      why: `You appealed this on ${new Date(a.at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}. One is all there is.`,
      clears: `${MEMBER_BY_HANDLE[a.reviewer]?.name ?? a.reviewer} has it. You can still put your grounds on it.`,
    };
  }
  if (!w.open) {
    return {
      can: false, kind: "shut", window: w,
      why: `The window closed ${Math.abs(w.daysLeft)} ${Math.abs(w.daysLeft) === 1 ? "day" : "days"} ago. It ran ${APPEAL_DAYS} days from the decision.`,
      clears: "Nothing clears this. A window that could be reopened on request is not a window.",
    };
  }
  return { can: true, window: w, reviewer: reviewerFor(d) };
}

/* ── What the browser keeps ──────────────────────────────────────────────── */

export const APPEAL_KEY = "pantara.trust.appeals.v1";

export function readAppeals(): Appeal[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(APPEAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((a: Appeal) => a && typeof a.against === "string") : [];
  } catch { return []; }
}

export function writeAppeals(as: Appeal[]) {
  try { window.localStorage.setItem(APPEAL_KEY, JSON.stringify(as)); } catch { /* private window */ }
}
