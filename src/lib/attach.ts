import { mulberry, hash, pick, int, chance } from "./rng";
import { MEMBERS, MEMBER_BY_HANDLE, BRICKS, BLOCKS, MEMBERSHIPS, ME } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { trustOf } from "./trust";
import { seatsOf } from "./company";

/* ─── ROUND 10 · §AK · ATTACHMENTS, AND WHO MAY SEE EACH ONE ─────────────────

   HIS ASK: *"Any profile can attach documents or anything else, personal or
   company. Work profile: proof of work from somewhere you worked. Company:
   company documents. Pantara Life: proof you are an art investor, or whatever
   the claim is."* And: *"You should be able to hide any of these features from
   the public or set bars."* **Per item, not per profile.**

   ⛔ THE VISIBILITY VOCABULARY IS NOT NEW AND MUST NOT BE. This product already
   has one, in `Consent`: `open | mutuals | society | private`, used for a
   record, a card and contactability, and a member has already learned it. A
   sixth word for the same idea on a different object is how a product ends up
   with four privacy models. So an attachment takes those four, plus the one
   thing he asked for that they cannot express — **a BAR**, which is
   `Society["bar"]`'s own shape: clear the numbers and you may read it.

   ⛔ AND A BAR IS NOT A STRONGER "private". It is the opposite kind of thing.
   `private` is a door with your name on it; a bar is a door with a NUMBER on
   it, and anybody who clears the number walks through without asking. That is
   the distinction the row has to draw, so the two never share a treatment.

   ⛔ WITHHELD IS NOT HIDDEN. `BRIEF-9V`'s rule for the Life card and
   `BRIEF-14`'s for the locked tiers agree: a thing you may not read is shown
   AS withheld, with the reason, rather than vanished. A list that silently
   omits rows teaches a reader that what they see is everything. So a barred
   attachment appears, named by its KIND and never by its title, with the
   number you would have to clear.                                            */

/* ⛔ NAMED `Reach`, NOT `Visibility`, AND THE COLLISION IS THE REASON.
   `types.ts` already exports `Visibility = "public" | "society" | "room"` —
   which is where a BRICK is posted, not who may read a file. Two types with one
   name in one codebase is how the wrong one gets imported at three in the
   morning. This is the four words from `Consent` plus a bar, and it is about
   REACH: how far the thing travels. */
export type Reach = "open" | "mutuals" | "society" | "private" | "bar";

export type AttachKind = "document" | "picture";

export interface Attachment {
  id: string;
  /** the member who attached it, and the only one who may change it */
  owner: string;
  /** what it hangs on */
  on: { kind: "member" | "brick" | "block"; id: string };
  /** which half of a member's profile, when it hangs on a member */
  half?: "work" | "life";
  kind: AttachKind;
  name: string;
  /** the member's own line about what it is. Never generated. */
  note?: string;
  /** what a reader learns from it if they can open it — the honest label for a
   *  thing this product cannot verify */
  claim: string;
  at: number;
  reach: Reach;
  /** only when `reach` is `bar` */
  bar?: { minDelivered: number; minStanding: number };
}

const WORK_DOCS: [string, string][] = [
  ["Reference — Ostium Systems.pdf", "Says they led the settlement work"],
  ["Audit report 2024.pdf", "A named firm signed the opinion"],
  ["CV.pdf", "Their own account of the last ten years"],
  ["Letter of engagement.pdf", "A client agreed terms with them"],
  ["Certificate — CREST.pdf", "A registry lists them"],
  ["Case summary, redacted.pdf", "Work they cannot name the client for"],
];
const CO_DOCS: [string, string][] = [
  ["Certificate of incorporation.pdf", "The company exists where it says it does"],
  ["Insurance schedule.pdf", "Cover is in place to a stated limit"],
  ["Accounts 2025.pdf", "Filed figures, not management ones"],
  ["Data processing addendum.pdf", "What they do with what you send them"],
  ["Capability statement.pdf", "Their own account of what they can do"],
];
const LIFE_DOCS: [string, string][] = [
  ["Collection valuation.pdf", "A valuer put a figure on it"],
  ["Membership card.jpg", "A body they say they belong to"],
  ["Race result 2025.pdf", "A result somebody else published"],
  ["Studio lease.pdf", "Where they work when they are not working"],
];
const PICTURES: [string, string][] = [
  ["Studio.jpg", "Where the work happens"],
  ["The team, 2025.jpg", "Who was there"],
  ["Rig under load.jpg", "The thing itself"],
  ["Site, day one.jpg", "Before"],
];

const VIS: Reach[] = ["open", "open", "open", "mutuals", "society", "private", "bar"];

let CACHE: Attachment[] | null = null;

function build(): Attachment[] {
  if (CACHE) return CACHE;
  const out: Attachment[] = [];
  let n = 0;
  /* ⛔ ROUND 12 · THE THIRD FORM OF THE LANDMINE, AND `npm run seed` FOUND IT.
     This read `id: at-${++n}` — a serial counter over every attachment in the
     record. Not a shifted draw and not a shifted pool: **a shifted POSITION.**
     Placing one scan-written brick gave it an attachment, and every id after it
     moved along by one: measured, 25 block attachments changed identity without
     a single value changing.

     ⛔ AN ID DERIVED FROM A COUNTER IS AN ID THAT DEPENDS ON EVERYTHING WRITTEN
     BEFORE IT. This one is derived from what it is attached to and its place
     among that thing's own attachments, so a new brick anywhere in the record
     cannot rename an attachment on a block. */
  const seq = new Map<string, number>();
  const add = (a: Omit<Attachment, "id">) => {
    const key = `${a.on.kind}-${a.on.id}`;
    const i = (seq.get(key) ?? 0) + 1;
    seq.set(key, i);
    n += 1;
    out.push({ ...a, id: `at-${key}-${i}` });
  };

  for (const m of MEMBERS) {
    if (m.handle === "pantara") continue;
    const rr = mulberry(hash(m.handle + "att"));
    const org = m.kind === "organisation";
    /* ⛔ NOT EVERY MEMBER HAS ONE. "Any profile CAN attach" is a capability, and
       a seed where everybody has used it cannot show the empty case — which is
       the state most profiles are in and the one the surface has to be right
       for first. */
    if (!chance(rr, org ? 0.8 : 0.45)) continue;

    const pool = org ? CO_DOCS : WORK_DOCS;
    const k = int(rr, 1, org ? 4 : 3);
    const taken = [...pool];
    for (let i = 0; i < k && taken.length; i++) {
      const [name, claim] = taken.splice(int(rr, 0, taken.length - 1), 1)[0];
      const reach = pick(rr, VIS);
      add({
        owner: m.handle, on: { kind: "member", id: m.handle }, half: "work",
        kind: "document", name, claim, at: NOW - int(rr, 20, 700) * DAY,
        reach,
        /* ⛔ ROUND 28 · L4 · 60–85 ON THE OLD SCALE IS 30–62 ON THE TRUST ONE.
           The derivation and the whole map are in `seed.ts`, above `SOCIETIES`. */
        bar: reach === "bar" ? { minDelivered: int(rr, 3, 12), minStanding: int(rr, 30, 62) } : undefined,
      });
    }
    /* a person's LIFE half gets its own, and they are a different kind of
       claim — §AK1's "proof you are an art investor, or whatever the claim is" */
    if (!org && chance(rr, 0.5)) {
      const [name, claim] = pick(rr, LIFE_DOCS);
      const reach = pick(rr, ["mutuals", "society", "private", "bar"] as Reach[]);
      add({
        owner: m.handle, on: { kind: "member", id: m.handle }, half: "life",
        kind: "document", name, claim, at: NOW - int(rr, 20, 500) * DAY,
        reach,
        /* ⛔ and 55–80 is 28–51. */
        bar: reach === "bar" ? { minDelivered: int(rr, 2, 8), minStanding: int(rr, 28, 51) } : undefined,
      });
    }
  }

  /* §AK4 + §AK5 · and on the work itself. A brick's attachments are what the
     issuer wants read BEFORE somebody takes it, so they are almost always open
     — a document nobody may read cannot inform a decision to take a job. */
  for (const b of BRICKS) {
    const rr = mulberry(hash(b.code + "att"));
    if (!chance(rr, 0.22)) continue;
    const pic = chance(rr, 0.45);
    const [name, claim] = pick(rr, pic ? PICTURES : WORK_DOCS);
    add({
      owner: b.issuer, on: { kind: "brick", id: b.code },
      kind: pic ? "picture" : "document", name, claim,
      at: b.postedAt, reach: chance(rr, 0.85) ? "open" : "society",
    });
  }
  /* ⛔ EVERY BLOCK GETS A PICTURE, AND THAT IS A DECISION RATHER THAN A ROLL.
     §AK5 is explicitly about this object — *"if you are building a new company
     or a new block from an existing company you should be able to add the logo
     of your company or anything you choose"* — and a block is the thing a
     company actually presents: one objective, four jobs, one holder. A mark
     belongs on all of them.

     ⚑ It was `chance(rr, 0.5)` first and ZERO of the nine blocks got one. Not a
     bug: checked against 400 synthetic ids and the first draw is uniform
     (193 under .5). The nine real ids simply all landed high — a 1-in-512
     coincidence, which is exactly the kind of thing a seeded demo hits and then
     ships as "the feature does not work". Recorded rather than quietly
     re-rolled until it looked right. */
  for (const bl of BLOCKS) {
    const rr = mulberry(hash(bl.id + "att"));
    const [pn, pc] = pick(rr, PICTURES);
    add({
      owner: bl.owner, on: { kind: "block", id: bl.id },
      kind: "picture", name: pn, claim: pc, at: bl.openedAt, reach: "open",
    });
    if (!chance(rr, 0.55)) continue;
    const [name, claim] = pick(rr, CO_DOCS);
    add({
      owner: bl.owner, on: { kind: "block", id: bl.id },
      kind: "document", name, claim, at: bl.openedAt, reach: "open",
    });
  }

  /* ⛔ AND THE ACCOUNT THE FOUNDER IS SIGNED IN AS IS GUARANTEED SOME.
     `ME` is `ines`, and the 45% roll missed her — so the OWNER's control, which
     is the whole of §AK2 and the only part of this feature that is a mechanism
     rather than a list, was unreachable in the running product. A demo where
     the one account you can drive cannot see the feature is a demo of a
     different product.

     Four, one for each of the reaches that behave differently, so pressing the
     control walks a real range rather than a single value. */
  const mineNow = out.filter((a) => a.owner === ME && a.on.kind === "member");
  for (const a of mineNow) out.splice(out.indexOf(a), 1);
  const FIXED: [string, string, Reach, "work" | "life"][] = [
    ["Reference — Ostium Systems.pdf", "Says they led the settlement work", "open", "work"],
    ["Letter of engagement.pdf", "A client agreed terms with them", "mutuals", "work"],
    ["Case summary, redacted.pdf", "Work they cannot name the client for", "bar", "work"],
    ["Collection valuation.pdf", "A valuer put a figure on it", "private", "life"],
  ];
  for (const [name, claim, reach, half] of FIXED) {
    add({
      owner: ME, on: { kind: "member", id: ME }, half,
      kind: "document", name, claim, at: NOW - (FIXED.length * 40) * DAY, reach,
      bar: reach === "bar" ? { minDelivered: 6, minStanding: 72 } : undefined,
    });
  }

  CACHE = out;
  return out;
}

export function attachmentsOn(kind: Attachment["on"]["kind"], id: string, half?: "work" | "life") {
  return build().filter((a) => a.on.kind === kind && a.on.id === id && (!half || a.half === half));
}

/** ⛔ CAN THIS READER OPEN IT, AND IF NOT, WHY NOT — one function, because a
 *  rule written twice is a rule that will disagree with itself. The reason is
 *  returned as well as the verdict: `BRIEF-4.md` §T, a refusal names its
 *  clause. */
export function mayOpen(a: Attachment, reader: string): { ok: boolean; why: string } {
  if (reader === a.owner) return { ok: true, why: "yours" };
  switch (a.reach) {
    case "open":
      return { ok: true, why: "anyone" };
    case "private":
      return { ok: false, why: "Only they can open this" };
    case "mutuals": {
      const ok = MEMBERS.some((m) => m.handle === reader) && sharesWork(reader, a.owner);
      return { ok, why: ok ? "you have worked with them" : "Only people they have worked with" };
    }
    case "society": {
      const mine = new Set(MEMBERSHIPS.filter((x) => x.handle === reader).map((x) => x.society));
      const theirs = MEMBERSHIPS.filter((x) => x.handle === a.owner).map((x) => x.society);
      const shared = theirs.find((s) => mine.has(s));
      /* a company's rooms are the rooms of the people seated in it */
      const seated = seatsOf(a.owner).map((s) => s.handle);
      const viaSeat = seated.length
        ? MEMBERSHIPS.filter((x) => seated.includes(x.handle)).map((x) => x.society).find((s) => mine.has(s))
        : undefined;
      const ok = !!(shared || viaSeat);
      return { ok, why: ok ? "a room you are both in" : "Only inside a room you are both in" };
    }
    case "bar": {
      /* ⛔ ROUND 28 · L4 · THE BAR IS AGAINST THE TRUST SCORE. *Every
         `minStanding` in this product moved onto one scale in one act, and the
         seeded ranges above moved with it — `BRIEF-28`: "a bar of 62 must not
         silently mean two things before and after."* */
      const tr = trustOf(reader);
      const delivered = BRICKS.filter((b) => b.holder === reader && (b.state === "verified" || b.state === "settled")).length;
      const need = a.bar ?? { minDelivered: 0, minStanding: 0 };
      const ok = delivered >= need.minDelivered && tr.score >= need.minStanding;
      return {
        ok,
        why: ok
          ? "you clear the bar"
          : `${need.minDelivered} confirmed and a trust score of ${need.minStanding}`,
      };
    }
  }
}

function sharesWork(a: string, b: string) {
  return BRICKS.some((x) =>
    (x.state === "verified" || x.state === "settled")
    && ((x.holder === a && x.issuer === b) || (x.holder === b && x.issuer === a)));
}

/** the four words a member already knows, plus the one that is a number */
export const REACH_WORD: Record<Reach, string> = {
  open: "Anyone",
  mutuals: "People they have worked with",
  society: "A room you are both in",
  private: "Only them",
  bar: "Anyone over a bar",
};

export const MY_REACH_WORD: Record<Reach, string> = {
  open: "Anyone",
  mutuals: "People you have worked with",
  society: "Your rooms",
  private: "Only you",
  bar: "Anyone over the bar",
};

/* ⛔ ROUND 26 · K4 · the re-export is gone — nothing imported it, and a second
   home for the constant is a second place for it to be read from. */
