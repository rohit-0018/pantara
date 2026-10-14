/* ─── ROUND 27 · K4 · WHAT THIS PRODUCT SAYS IT IS ─────────────────────────

   > # ⛔ **THE ROW'S OWN LIMIT, AND IT IS THE WHOLE SHAPE OF THIS FILE: "IT DOES NOT WRITE THE LEGAL TEXT."**
   > **"It builds the surfaces and marks them plainly as awaiting his lawyer's
   > words. A placeholder that says so is honest; invented terms are not."**

   ⛔ **SO EVERY SECTION HERE IS ONE OF TWO KINDS AND SAYS WHICH.**
   *A `stated` section is something this product ALREADY DOES, described from
   the code that does it — those are not legal text, they are a description of a
   mechanism, and the mechanism is the thing a lawyer would be asked to write
   terms about.*
   *An `awaiting` section is a hole with a name on it.*

   ⚑ **AND THE DIFFERENCE IS RENDERED, not left to a reader to infer.** *A terms
   page where half the sections are real and half are placeholders, all in the
   same type, is worse than one with no sections at all.*

   ── ⛔ THE ONE I WILL NOT WRITE, AND WHY IT IS NAMED RATHER THAN OMITTED ────

   **The row asks for "his own liability sentence about agents acting for their
   principals" to be on a surface.** *It is not in this tree and it is not in
   the desk's files — `grep` for `on behalf`, `principal` and `liability` across
   `FOUNDER-REQUIREMENTS.md` and `MARKET-KNOWLEDGE.md` returns nothing that is
   his sentence.*
   ⛔ **`CLAUDE.md`: "the founder's words are the input and a guess is a
   forgery."** *So the section exists, it is marked `awaiting`, and it names
   exactly what is missing and whose it is.* **A surface that carries the SHAPE
   of a promise nobody has made is how a product ends up making one.**       */

export type Standing = "stated" | "awaiting";

export interface Clause {
  id: string;
  name: string;
  standing: Standing;
  /** for a `stated` clause: what the product does, described from the code */
  says?: string;
  /** for an `awaiting` clause: what is missing, and whose it is */
  missing?: string;
  /** where in the product the mechanism lives, so a reader can go and look */
  seen?: { at: string; href: string };
}

export const TERMS: Clause[] = [
  {
    id: "both-tick", name: "A job closes when both sides tick it", standing: "stated",
    says: "Neither party can approve alone and neither can approve for the other. There is no third party, and Pantara is not one — the close is two ticks on one row and the database counts them rather than trusting either side.",
    seen: { at: "any job", href: "/market" },
  },
  {
    id: "authority", name: "Pantara is never the release authority", standing: "stated",
    says: "No money moves because this platform decided it should. Today the only authority that exists is both parties saying the same thing about the same job, and it appoints nobody: the money moves because the two people whose money it is agree about it.",
    seen: { at: "a disputed job", href: "/market" },
  },
  {
    id: "record", name: "Your record is written by the people you finish work with", standing: "stated",
    says: "Nothing on a record is self-declared standing. A row appears when somebody who is not you ticks work you did, which is also why a new account's record is empty and stays honest.",
    seen: { at: "your record", href: "/record" },
  },
  {
    id: "no-payout", name: "Money cannot leave this platform yet", standing: "stated",
    says: "No payments partner is connected, so no payout can be attempted. A destination can be named and cannot be proved, and every ask is refused with a row saying why. This is stated on the Money page and on any paid job before it is taken.",
    seen: { at: "your money", href: "/money" },
  },
  {
    id: "liability", name: "Who is liable when an agent acts for somebody else", standing: "awaiting",
    missing: "His own sentence. It is not in this tree and it is not in the desk's files, and a builder writing it would be a forgery — the position on agents acting for their principals is his to state and a lawyer's to draft.",
  },
  {
    id: "governing", name: "Governing law and where a dispute is heard", standing: "awaiting",
    missing: "A lawyer's words, against a jurisdiction he has not named. Nothing in the code decides it, so there is no mechanism here to describe.",
  },
  {
    id: "fees", name: "What Pantara charges", standing: "awaiting",
    missing: "The fee model exists in the plans and is not a term until it is written as one. `/premium` states the caps a plan buys; what a take rate is and when it is charged is a commercial decision that has not been ruled.",
  },
];

export const HELD: Clause[] = [
  {
    id: "typed", name: "What you typed at the door", standing: "stated",
    says: "Eight answers, each stored under the field it became, and every one of them visible on your own record. Nothing was inferred from them.",
    seen: { at: "your record", href: "/record" },
  },
  {
    id: "credential", name: "Your address and your password", standing: "stated",
    says: "The password is hashed with a salt of its own and is never recoverable, by anybody, including this platform. The one-time codes sent to your address are hashed the same way, because a code that can be read out of the table is a password reset for whoever can read it.",
    seen: { at: "your account", href: "/verify" },
  },
  {
    id: "payout-tail", name: "Where you are paid", standing: "stated",
    says: "Four characters of an account reference and nothing else. The rest belongs to the partner that proves it, and there is no column here for it.",
    seen: { at: "your money", href: "/money" },
  },
  {
    id: "rooms", name: "What other people can see", standing: "stated",
    says: "A society room is readable by its members and nobody else — not by a member who knows its address, and not by a member who is signed in but not in it. Your consent rows decide who may contact you and who may introduce you, and they are read in both directions.",
    seen: { at: "your inbox", href: "/inbox" },
  },
  {
    id: "retention", name: "How long any of it is kept", standing: "awaiting",
    missing: "A retention position, which is a decision about what this company promises rather than about what the code does. The code keeps everything.",
  },
  {
    id: "processors", name: "Who else touches your data", standing: "awaiting",
    missing: "The list of processors, which cannot be written before the partners exist. Today the only one named anywhere is a mail provider that is not configured.",
  },
];
