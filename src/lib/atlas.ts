/* ─── ROUND 18 · S5 · THE MAP, AND EVERY PLACE ON IT CARRIES A FACT ──────────

   ⛔ **A MAP THAT SHOWS WHERE THINGS ARE HAPPENING IS NAVIGATION. A LIST OF
   NAMES IS A TABLE OF CONTENTS.** `BRIEF-18` S5, and it is the difference
   between a front page somebody scans once and one they come back to.

   `surfaces.ts` already gives every place a NAME and a plain line saying what
   it is FOR. That is a description, and a description does not change. This
   file gives each one a FIGURE — nine jobs you could take, two waiting on your
   tick, £12,400 released this week — read off the record on every render.

   ── ⛔ AND IT IS STATED ONCE, WHICH IS THE HALF THAT MATTERS ────────────────

   `Rail.tsx` already carried its own definitions of "my work" and "the inbox",
   and its own comment records why: *"the rail said 11, the page said 24 and the
   hero said 17, because three files each had their own idea of what my work
   is."* A map with a fourth idea would be that fault with a nicer view.

   **So the rail reads this file too.** One definition per place, in one place,
   and the badge beside a name and the figure under it cannot disagree.

   ── WHAT COUNTS AS A FACT HERE ─────────────────────────────────────────────

   ⛔ EVERY LINE NAMES WHAT IT COUNTED. Not "12 things" — *12 jobs you could
   take*, and the noun is the row. A figure whose noun is vague is a figure
   nobody can check, which is the one rule this product does not bend.

   ⚑ AND A ZERO IS A READING. A place with nothing happening says so quietly
   rather than being hidden: *nothing waiting* is information, and a map that
   only shows the busy places is a map that hides where you are needed. */
import { BRICKS, BLOCKS, MEMBERSHIPS, SETTLEMENTS, MEMBER_BY_HANDLE } from "./seed";
import { THREADS, REQUESTS, POSTS, CALLS, REPORTS, CONTRACTS } from "./content";
import { NOW, DAY } from "./taxonomy";
import { creditsOf } from "./credits";
import { standingOf } from "./standing";
import { tierOf } from "./escalation";
import { visibleBricks } from "./market";
import { markets, FLOWS, runsFor, MEDIAN } from "./house";
import { matchesFor } from "./life";
import { edges } from "./network";

export interface PlaceState {
  slug: string;
  /** the figure, ready to render. Empty when the place has no live quantity. */
  figure: string;
  /** what it counted, in the product's own nouns */
  says: string;
  /** true when the honest reading is nothing-is-happening */
  quiet: boolean;
}

const WEEK = 7 * DAY;
const money = (v: number) => (v >= 1000 ? `£${(v / 1000).toFixed(1)}k` : `£${v}`);

/** ⛔ ONE DEFINITION OF MY WORK: everything you hold that has not finished.
    `Rail.tsx` used to hold its own copy of this line.
    ⚑ ROUND 25 · J6 · AND "MY" IS A PARAMETER NOW. *It meant the protagonist —
    a constant — so the badge on the rail counted her work for everybody.* */
export const myWork = (me: string) =>
  BRICKS.filter((b) => b.holder === me && !["settled", "returned", "expired"].includes(b.state));

/** ⛔ ONE DEFINITION OF THE INBOX: unread threads plus requests still open. */
export const myInbox = (me: string) => {
  const unread = THREADS.filter((t) => {
    const last = t.messages[t.messages.length - 1];
    return last && (t.readUpTo[me] ?? 0) < last.at && t.members.includes(me);
  }).length;
  /* ⛔ ROUND 25 · J6 · AND THE REQUESTS ARE THE MEMBER'S TOO. *The unread half
     was scoped and this half was not, so a member who had just joined met a
     badge reading 7 for requests addressed to somebody else.* **A count on the
     rail is a promise that something is waiting for YOU.** */
  return unread + REQUESTS.filter((r) => r.state === "open" && r.to === me).length;
};

/* ─── ROUND 26 · K4 · THE MAP ANSWERS FOR WHOEVER IS READING IT ────────────
   ⛔ **TWENTY-FOUR READS OF THE PROTAGONIST IN ONE FILE, AND IT IS THE FILE
   EVERY PLACE IN THE RAIL ASKS FOR ITS FIGURE.** *"3 of your jobs are in the
   quiet half", "is your tier", the standing on the door, the rooms you are in,
   the calls ahead of you — all hers, on the map every member navigates by.*
   ⚑ **THREE OF THESE TOOK `me: string = ME` ALREADY.** *The default is what
   kept them wrong: `myWork()` with no argument reads as "my work" and compiles
   for ever.* **`K1` proved the method on `lib/market.ts` and it is the same
   here — the parameter is required, and `tsc` names every caller.** */
export function atlas(me: string): PlaceState[] {
  const open = visibleBricks(me).filter((b) => b.state === "open" && !b.holder && b.issuer !== me);
  const mine = myWork(me);
  /* ⛔ YOURS, NOT THE PLATFORM'S. The first version summed every release on the
     record — £205.9k — under a line on YOUR money door. A figure on a map is an
     answer to "should I go there", and a number about strangers is not one. */
  const releasedThisWeek = SETTLEMENTS
    .filter((r) => r.kind === "release" && r.at > NOW - WEEK && (r.to === me || r.from === me))
    .reduce((t, r) => t + r.gbp, 0);
  const cr = creditsOf(me);
  const st = standingOf(me);
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === me).length;
  const myBlocks = BLOCKS.filter((b) =>
    b.owner === me || BRICKS.some((x) => x.block === b.id && (x.holder === me || x.issuer === me))).length;
  const settledThisWeek = BRICKS.filter((b) => b.state === "settled" && (b.settledAt ?? 0) > NOW - WEEK).length;
  const postsToday = POSTS.filter((p) => p.at > NOW - DAY).length;
  const callsAhead = CALLS.filter((c) => c.start > NOW && (c.requester === me || c.recipient === me)).length;
  const reachable = new Set(edges().flatMap((e) => [e.a, e.b])).size;
  const openReports = REPORTS.filter((r) => r.state === "open").length;
  const worst = markets()[0];
  const runsToday = FLOWS.reduce((t, f) => t + runsFor(f).filter((r) => r.at > NOW - DAY).length, 0);
  const matches = matchesFor(me).length;
  const myDelivered = BRICKS.filter((b) => b.holder === me && (b.state === "verified" || b.state === "settled")).length;
  /* ⛔ THE WORKSHOP AND THE CLERK USED THE SAME COUNT — "your open jobs" — for
     two different reasons, which is one figure answering two questions and
     therefore answering neither. The Workshop is where your jobs go; the Clerk
     is what it has drawn for you. */
  const myCodes = new Set(BRICKS.filter((b) => b.issuer === me || b.holder === me).map((b) => b.code));
  const CONTRACTS_FOR_ME = CONTRACTS.filter((c) => myCodes.has(c.brick)).length;
  const mem = MEMBER_BY_HANDLE[me];
  const declared = (mem?.domains.length ?? 0) + (mem?.registrations.length ?? 0)
    + (mem?.capital && mem.capital !== "none" ? 1 : 0) + (mem?.location ? 1 : 0)
    + (mem?.personal ? 1 : 0);

  const rows: [string, string, string][] = [
    ["market", String(open.length), open.length === 1 ? "job you could take" : "jobs you could take"],
    ["work", String(mine.length), mine.length === 1 ? "job you hold" : "jobs you hold"],
    ["inbox", String(myInbox(me)), "unread and unanswered"],
    ["wire", String(postsToday), postsToday === 1 ? "post today" : "posts today"],
    ["money", money(releasedThisWeek), "released this week"],
    ["record", String(myDelivered), myDelivered === 1 ? "piece of confirmed work" : "pieces of confirmed work"],
    ["make", String(BRICKS.filter((b) => b.issuer === me && b.state === "open").length), "of your jobs are in the market"],
    ["projects", String(myBlocks), myBlocks === 1 ? "project you are in" : "projects you are in"],
    ["network", String(reachable), "people reachable through confirmed work"],
    ["consensus", String(settledThisWeek), "jobs settled this week"],
    ["analyst", String(cr.left), cr.left === 1 ? "credit left this month" : "credits left this month"],
    ["clerk", String(CONTRACTS_FOR_ME), CONTRACTS_FOR_ME === 1 ? "contract it has drawn for you" : "contracts it has drawn for you"],
    ["trust", String(openReports), openReports === 1 ? "open report on the platform" : "open reports on the platform"],
    ["premium", tierOf(me), "is your tier"],
    ["race", String(Math.round(st.score)), "standing, out of a hundred"],
    ["societies", String(myRooms), myRooms === 1 ? "room you are in" : "rooms you are in"],
    ["life", String(matches), matches === 1 ? "person who wants what you have" : "people who want what you have"],
    ["workroom", String(callsAhead), callsAhead === 1 ? "call ahead of you" : "calls ahead of you"],
    /* ⛔ NOT A COUNT OF OTHER MEMBERS. The first version said "63 members who
       finished it", which tells you nothing about whether YOU should go there.
       What your setup door is for is what you have declared about yourself. */
    ["onboarding", String(declared), declared === 1 ? "thing you have declared about yourself" : "things you have declared about yourself"],
    ["seo", `${Math.round((worst?.visibility ?? 0) * 100)}%`, `in ${worst?.name ?? "your worst market"}, against a ${Math.round(MEDIAN * 100)}% median`],
    ["flows", String(runsToday), runsToday === 1 ? "run without you today" : "runs without you today"],
  ];

  return rows.map(([slug, figure, says]) => ({
    slug, figure, says,
    quiet: figure === "0",
  }));
}

/* ⛔ THE FIGURE THE RAIL BADGES, AND IT IS THE SAME ARITHMETIC. Two places wear
   a count in the rail; both read the definitions above rather than their own. */
export function railCounts(me: string): Record<string, number> {
  return { work: myWork(me).length, inbox: myInbox(me) };
}

/** the one waiting-on-a-tick figure, for the surfaces that print it */
export function waitingOnATick(me: string): number {
  return BRICKS.filter((b) => b.state === "delivered"
    && ((b.holder === me && !b.approvals.holder) || (b.issuer === me && !b.approvals.issuer))).length;
}
