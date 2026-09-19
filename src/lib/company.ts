import { mulberry, hash, pick, int, chance } from "./rng";
import { MEMBERS, MEMBER_BY_HANDLE, BRICKS } from "./seed";
import { DAY, NOW } from "./taxonomy";
import type { DomainId } from "./types";

/* ─── ROUND 10 · §AJ · THE COMPANY ACCOUNT ───────────────────────────────────

   HIS ASK: *"A new kind of account: a company profile. You are doing a startup
   or you are an established company. Both cases."* And: *"The person who has
   the company account should also have functionality to add other people, and
   you can see the company tree and multiple people who are involved, with
   profiles in Pantara."*

   ⛔ TWO CASES, AND THEY ARE NOT A LABEL ON ONE CASE. A startup and an
   established company want opposite things from this product and the page has
   to know which it is looking at:

     · a STARTUP is looking for people and money, has little record of its own,
       and its argument is the records of the people IN it — so the tree is the
       profile;
     · an ESTABLISHED company has a record, is mostly ISSUING work, and its
       argument is what it has settled — so the record is the profile and the
       tree is the org behind it.

   The page reads `stage` and leads with the half that is true.

   ⛔ AND THE TREE IS NOT AN ORG CHART. Refero's reference for this is The Org
   (theorg.com/org/google, screen 9152c827), opened and read: a root card, a
   connector bar, rows of reports, each node carrying a NAME, a JOB TITLE and a
   count of people under it. Two things are taken and one is refused.

   TAKEN: the shape — one root, a bar, rows; and the per-node count of how many
   are under somebody, which is the only figure that makes a tree navigable.

   ⛔ REFUSED: the job title as the node's second line, and the forty identical
   bordered white cards it sits in. **A title is a claim nobody checked.** This
   product's whole argument is that the only claim that counts is one another
   party ticked, and a company tree that ranks people by self-declared seniority
   would be the first surface in Pantara to rank anybody on anything but the
   record. So a node's second line is CONFIRMED DELIVERIES, and the role is
   there as the member's own word, in the muted weight this product gives every
   declared thing. `BRIEF-14`: the forty cards are forty rules in each member's
   own face colour, and only the root keeps a ground.                         */

export type Stage = "startup" | "established";

export interface Company {
  handle: string;
  stage: Stage;
  /** the member's own sentence about the founding, never a date we compute on */
  founded: string;
  /** what they say they do — one line, theirs */
  about: string;
  /** the account holder: the person who opened it and may add others */
  holder: string;
}

export interface Seat {
  company: string;
  handle: string;
  /** their own word for what they do here. Declared, never confirmed. */
  role: string;
  /** who added them. `null` only for the holder. */
  addedBy: string | null;
  addedAt: number;
}

const ROLES_STARTUP = ["Founder", "Co-founder", "Engineering", "Design", "Operations", "First hire", "Advisor"];
const ROLES_ESTABLISHED = ["Partner", "Director", "Principal", "Associate", "Head of delivery", "Counsel", "Analyst"];

let CACHE: { companies: Map<string, Company>; seats: Seat[] } | null = null;

function build() {
  if (CACHE) return CACHE;
  const companies = new Map<string, Company>();
  const seats: Seat[] = [];
  const orgs = MEMBERS.filter((m) => m.kind === "organisation" && m.handle !== "pantara");
  /* the people who can be seated, in a stable order */
  const people = MEMBERS.filter((m) => m.kind === "person" && !m.removed).map((m) => m.handle);

  for (const org of orgs) {
    const rr = mulberry(hash(org.handle + "co"));
    const stage: Stage = chance(rr, 0.4) ? "startup" : "established";
    /* the holder and the seats are drawn from real members, because §AJ4's
       whole point is that every person in the tree IS a Pantara profile */
    const pool = [...people];
    const take = () => pool.splice(int(rr, 0, pool.length - 1), 1)[0];
    const holder = take();
    companies.set(org.handle, {
      handle: org.handle, stage, holder,
      founded: stage === "startup"
        ? `Founded ${int(rr, 1, 3)} years ago`
        : `Trading since ${2026 - int(rr, 8, 24)}`,
      about: org.bio,
    });
    seats.push({ company: org.handle, handle: holder, role: stage === "startup" ? "Founder" : "Partner", addedBy: null, addedAt: NOW - int(rr, 300, 900) * DAY });

    /* a startup is small and flat; an established company is bigger and has a
       second level, which is what makes the tree worth drawing at all */
    const n = stage === "startup" ? int(rr, 2, 4) : int(rr, 5, 9);
    const added: string[] = [holder];
    for (let i = 0; i < n && pool.length; i++) {
      const h = take();
      /* the first two are added by the holder; after that anybody already
         seated may add, which is how a tree gets a second level */
      const by = i < 2 || stage === "startup" ? holder : pick(rr, added);
      seats.push({
        company: org.handle, handle: h,
        role: pick(rr, stage === "startup" ? ROLES_STARTUP : ROLES_ESTABLISHED),
        addedBy: by, addedAt: NOW - int(rr, 10, 280) * DAY,
      });
      added.push(h);
    }
  }
  CACHE = { companies, seats };
  return CACHE;
}

export function companyOf(handle: string): Company | null {
  return build().companies.get(handle) ?? null;
}

export function seatsOf(company: string): Seat[] {
  return build().seats.filter((s) => s.company === company);
}

/** every company a person holds a seat in — the other direction, for a record */
export function seatsFor(handle: string): Seat[] {
  return build().seats.filter((s) => s.handle === handle);
}

export interface TreeNode {
  seat: Seat;
  name: string;
  /** confirmed deliveries — the only figure in this product that is not a claim */
  confirmed: number;
  under: TreeNode[];
  /** how many sit below them at any depth, which is what makes a tree navigable */
  below: number;
}

export function treeOf(company: string): TreeNode | null {
  const seats = seatsOf(company);
  const root = seats.find((s) => s.addedBy === null);
  if (!root) return null;
  const confirmedFor = (h: string) =>
    BRICKS.filter((b) => b.holder === h && (b.state === "verified" || b.state === "settled")).length;

  const node = (s: Seat): TreeNode => {
    const under = seats.filter((x) => x.addedBy === s.handle).map(node);
    return {
      seat: s,
      name: MEMBER_BY_HANDLE[s.handle]?.name ?? s.handle,
      confirmed: confirmedFor(s.handle),
      under,
      below: under.reduce((t, u) => t + 1 + u.below, 0),
    };
  };
  return node(root);
}

/** the fields the company's people have actually confirmed work in */
export function fieldsOf(company: string): DomainId[] {
  const hs = new Set(seatsOf(company).map((s) => s.handle));
  const out = new Set<DomainId>();
  for (const b of BRICKS) {
    if (!hs.has(b.holder ?? "")) continue;
    if (b.state === "verified" || b.state === "settled") out.add(b.domain);
  }
  return [...out];
}

/** ⛔ §AJ2 · THE ONE THING A COMPANY HAS THAT A PERSON CANNOT.
 *  A person's record is what they finished. A company's is what its people are
 *  holding RIGHT NOW — work in several hands at once, which no individual
 *  record can show and which is the actual reason to have the account. */
export function openWorkOf(company: string) {
  const hs = new Set(seatsOf(company).map((s) => s.handle));
  return BRICKS.filter((b) => hs.has(b.holder ?? "") && (b.state === "held" || b.state === "delivered"));
}
