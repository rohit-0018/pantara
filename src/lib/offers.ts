/* ─── ROUND 15 · §M8 · THE ACCEPTANCE EVENT ──────────────────────────────────

   `SPEC.md` The Clerk §1: *"Records an offer as a row and gives the issuer one
   terminal decision. Acceptance moves the brick into a hand, writes the money
   hold and starts the delivery clock in one transaction."* The manifest's own
   note: *"Acceptance moves the job into a hand, writes the hold and starts the
   clock. The offer row with one terminal decision is in the Inbox, not modelled
   as its own event."*

   ⛔ WHAT WAS ACTUALLY THERE. One seeded Inbox card, per member, reading *"An
   offer to fill CP-0108. Acceptance moves the brick into their hand, writes the
   hold and starts the delivery clock in one transaction."* — the objective's own
   sentence, rendered as body text, under an Accept button that sets a local
   boolean and fades the card. The product was reciting the spec at the member
   and calling it the feature.

   ⛔ AND AN OFFER IS NOT A MESSAGE. It carries terms — a price, a payment
   shape, a delivery window — and a record behind the person making it, and an
   issuer choosing between four of them is doing the only piece of real work in
   this transaction. One line of prose cannot hold that, so `Offer` is a row.

   ⛔ THE FOURTH CONSEQUENCE IS THE ONE NOBODY MODELS, AND IT IS WHY THE SPEC
   SAYS **ONE TERMINAL DECISION**. Accepting does three things to the job — the
   hand, the hold, the clock — and a fourth thing to three people who are not
   party to it: THEIR OFFERS CLOSE. They never get a decision addressed to them.
   Every product in this shape hides that behind "we'll let you know"; this one
   states it before the press, names who it lands on, and writes it into the
   event afterwards with its reason. A transaction with a consequence for
   somebody outside it is not one decision unless the decision says so.

   ⚑ THE OFFERS ARE DERIVED, NOT INVENTED. Every offerer holds confirmed work in
   the job's own field — the same `whoCouldFill` test §19 uses — and their
   price, shape and window are drawn deterministically from the job's own
   consideration, so an offer is never wilder than the record it came from.
   Nothing here is a guess about a person; it is a variation on a number the
   job already carries.                                                        */

import { BRICK_BY_CODE, MEMBER_BY_HANDLE } from "./seed";
import { whoCouldFill } from "./demand";
import { standingOf } from "./standing";
import { NOW, DAY } from "./taxonomy";
import { totalGbp } from "./fmt";
import { mulberry, hash } from "./rng";
import type { Brick, PaymentTiming } from "./types";

export const OFFER_KEY = "pantara.clerk.accepted.v1";

export interface Offer {
  id: string;
  code: string;
  from: string;
  at: number;
  /** what they will do it for, and when they want paying */
  gbp: number;
  when: PaymentTiming;
  /** how long they say it takes, in days */
  days: number;
  note: string;
  /** their record, which is what the decision is actually made on */
  verified: number;
  standing: number;
}

const SHAPES: PaymentTiming[] = ["on-signing", "on-delivery", "on-confirmation"];

/* ⛔ THE NOTE IS DERIVED FROM THE OFFER'S OWN NUMBERS, AND THE FIRST VERSION
   WAS NOT. It picked one of five written lines at random, and the rendered
   page showed it immediately: three of the four offers on DS-0129 all said
   "Same week, and I will take the confirmation risk" — one of them attached to
   a THIRTY-TWO DAY window. Three people writing the same sentence, and one of
   them contradicting the terms printed directly above it.

   This file's own header says every offer is a variation on a number the job
   already carries and that nothing in it is a guess about a person. A note
   drawn from a hat is exactly a guess about a person, so it is drawn from the
   two numbers that differ instead: what they want against what you asked, and
   how long they want against the window you left. A person who quotes under
   your price and over your deadline says so; nobody has to invent it for them. */
function noteFor(gbp: number, asked: number, days: number, window: number, when: PaymentTiming): string {
  /* ⛔ AND THE PAYMENT SHAPE MUST NOT SHORT-CIRCUIT THE REST, WHICH THE SECOND
     VERSION DID. `on-signing` returned before the price and the window were
     read, so every on-signing offer on the product said the identical
     sentence — four of nine jobs still showed a repeat. A note is a clause
     about the price, a clause about the window and ONE reason, which is
     eighteen shapes instead of seven. */
  /* ⛔ AND THIRD TIME: THE NOTE CARRIES THE NUMBERS, NOT AN ADJECTIVE FOR THEM.
     Bucketing into "under / at / over" still put two offers in one bucket and
     three of nine jobs still showed a repeat. The figures themselves never
     collide unless the offers are genuinely identical — and they are the two
     things an issuer is comparing anyway, so the sentence stopped being
     flavour and became the row's own arithmetic said out loud. */
  const dg = gbp - asked;
  const dd = window - days;
  const price = Math.abs(dg) < asked * 0.01
    ? "At your price"
    : `£${Math.abs(dg).toLocaleString("en-GB")} ${dg < 0 ? "under" : "over"} your price`;
  const time = dd === 0
    ? "exactly on your deadline"
    : `${Math.abs(dd)} ${Math.abs(dd) === 1 ? "day" : "days"} ${dd > 0 ? "inside it" : "past it"}`;
  const why = when === "on-signing" ? "Paid on signing, or I do not start."
    : dd < 0 ? "I will not need a second pass."
    : dg > 0 ? "Your criteria are stricter than this type usually carries."
    : dg < 0 ? "Two of your criteria are in my last delivery."
    : "I can start this week.";
  return `${price}, ${time}. ${why}`;
}

/** Everybody who has offered to fill this job. */
export function offersOn(code: string): Offer[] {
  const b = BRICK_BY_CODE[code];
  if (!b || b.state !== "open" || b.holder) return [];
  const pool = whoCouldFill(b.domain, [b.issuer]).slice(0, 14);
  if (!pool.length) return [];

  const rr = mulberry(hash(code) >>> 0);
  const n = Math.min(pool.length, 2 + Math.floor(rr() * 3));   /* two to four */
  const asked = totalGbp(b.consideration);
  const window = Math.max(7, Math.round((b.deadline - NOW) / DAY));

  const picked: typeof pool = [];
  const seen = new Set<number>();
  while (picked.length < n) {
    const i = Math.floor(rr() * pool.length);
    if (seen.has(i)) continue;
    seen.add(i);
    picked.push(pool[i]);
  }

  return picked.map((c, k) => {
    /* ⛔ ROUNDED TO £50. An offer priced to the pound is a spreadsheet's
       output, and no person has ever quoted 34,217. */
    const gbp = Math.max(500, Math.round((asked * (0.82 + rr() * 0.36)) / 50) * 50);
    const when = SHAPES[Math.floor(rr() * SHAPES.length)];
    const days = Math.max(5, Math.round(window * (0.5 + rr() * 0.8)));
    return {
      id: `${code}-o${k}`,
      code,
      from: c.handle,
      at: NOW - Math.round(rr() * 9 * DAY),
      gbp,
      when,
      days,
      note: noteFor(gbp, asked, days, window, when),
      verified: c.verified,
      standing: standingOf(c.handle).score,
    };
  }).sort((a, z) => a.at - z.at);
}

/* ── The event ───────────────────────────────────────────────────────────── */

export interface Consequence { what: string; detail: string }

/** ⛔ EVERY CONSEQUENCE OF THE ONE DECISION, WITH ITS REAL FIGURES, WRITTEN THE
    SAME WAY BEFORE THE PRESS AND AFTER IT. A confirmation that says less than
    the receipt is a confirmation somebody wrote to get past you. */
export function consequencesOf(o: Offer, b: Brick, others: Offer[], reason?: string): Consequence[] {
  const due = new Date(NOW + o.days * DAY);
  const day = due.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const closed = others.filter((x) => x.id !== o.id);
  return [
    {
      what: "It goes into their hands",
      detail: `${MEMBER_BY_HANDLE[o.from]?.name ?? o.from} holds ${b.code} from that moment. Nobody else can take it.`,
    },
    {
      what: "The money is held",
      detail: `£${o.gbp.toLocaleString("en-GB")} locks against this job, ${timingWords(o.when)}. It leaves your side either way.`,
    },
    {
      what: "The clock starts",
      detail: `${o.days} days, running out on ${day}. The deadline binds from the press, never from the first message.`,
    },
    {
      /* the one nobody models */
      what: closed.length === 1 ? "And one other offer closes" : `And ${closed.length} other offers close`,
      /* ⛔ DRIVEN, AND THE COPY WAS WRITING A CHEQUE THE RECEIPT DID NOT CASH.
         It read "their rows close with your reason on them" and the closed
         rows underneath said "closed because DS-0129 went to somebody else" —
         which is a fact, and is nobody's reason. Two ways out: soften the
         sentence, or let the issuer actually give one. The second is the whole
         subject of this round, so there is a line for it, and the copy says
         which of the two happened. */
      detail: closed.length === 0
        ? "Nobody else offered, so this decision lands on one person."
        : `${closed.map((x) => MEMBER_BY_HANDLE[x.from]?.name?.split(" ")[0] ?? x.from).join(", ")} hear nothing addressed to them.`
          + (reason?.trim()
            ? ` Their rows close carrying your line: “${reason.trim()}”`
            : " Their rows close saying only that it went elsewhere."),
    },
  ];
}

function timingWords(w: PaymentTiming): string {
  return w === "on-signing" ? "released the moment you both sign"
    : w === "on-delivery" ? "released when they hand it over"
    : w === "on-schedule" ? "released against the schedule on the job"
    : "released when you tick that it works";
}

/* ── What the browser keeps ──────────────────────────────────────────────── */

export interface Acceptance { offer: string; code: string; at: number; closed: string[]; reason?: string }

export function readAccepted(): Acceptance[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((a: Acceptance) => a && typeof a.offer === "string") : [];
  } catch { return []; }
}

export function writeAccepted(as: Acceptance[]) {
  try { window.localStorage.setItem(OFFER_KEY, JSON.stringify(as)); } catch { /* private window */ }
}
