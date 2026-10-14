export interface Surface {
  slug: string; name: string; group: string; section: string;
  objectives: number; blurb: string;
  /** What a stranger gets here, in one plain line. */
  plain: string;
  /** Where it sits in the switcher, phrased as a job rather than a category. */
  job: "Find work" | "Do the work" | "Get paid" | "Talk to people" | "Know the market" | "Belong somewhere" | "Run your account";
  icon: string;
  primary?: boolean;
}

/* Twenty surfaces. The count on each is the number of numbered objectives
   SPEC.md gives that part.
   Was: nineteen surfaces, 254 objectives. The count on each is the number of
   numbered objectives SPEC.md gives that part, and MANIFEST.tsv holds a row for
   every one — an agent found the home page citing the manifest by name while
   printing 254 against a file holding 224, because the two House surfaces were
   counted here and absent there. They are in it now. */
/* ⛔ ROUND 38 · N5 · `as const`, AND IT IS NOT A TIDY-UP — IT IS WHAT MAKES A
   MISSING STATUS ROW A COMPILER ERROR.
   *This was `Surface[]`, so `slug` was `string`, so `SURFACE_STATUS`'s
   `Record<string, …>` said every string is a key.* **`N3` added `faults` here
   and not there, `tsc` passed, and `/` — the front door — served "Something on
   this page failed" to every signed-in member until this round drove it.**
   ⚑ *`ROUND-26`'s lesson word for word: eleven libraries took `me: string =
   ME` and what made each of them wrong was that getting it right was
   OPTIONAL.* **Making it required turned one edit into a list of real call
   sites there, and turns a forgotten row into a red build here.** */
export const SURFACES = [
  { slug: "market",     name: "The Market",     group: "Market",  section: "1 · The Core Business", objectives: 31, blurb: "Where anyone states what they want and anyone states what they will supply.", plain: "Say what you want, or take what somebody else wants done.", job: "Find work", icon: "market", primary: true },
  { slug: "analyst",    name: "Pantara Analyst",group: "System",  section: "2 · The System",        objectives: 14, blurb: "The conversation through which most of Pantara is used.", plain: "Ask for anything. It answers from work that was actually finished.", job: "Find work", icon: "analyst" },
  { slug: "clerk",      name: "The Clerk",      group: "System",  section: "2 · The System",        objectives: 17, blurb: "Writes the contract for work two members already agreed on.", plain: "Turns what you agreed into a contract both sides sign.", job: "Do the work", icon: "clerk" },
  { slug: "trust",      name: "Trust & Safety", group: "System",  section: "2 · The System",        objectives: 11, blurb: "Reports, blocks, restriction, removal, and the delivery dispute.", plain: "Report someone, block someone, or settle a disagreement.", job: "Run your account", icon: "trust" },
  /* ⛔ ROUND 38 · N3 · the operator's log. *It is a SURFACE and not an api route
     because a person reads it; `/api/health` is what a machine polls.*
     ⛑ **Its `job` is "Run your account" — the closest of the seven, and the
     seven are MEMBER jobs.** *An eighth invented for one operator page would
     widen a member-facing taxonomy to describe something no member does.* */
  { slug: "faults",     name: "Faults",         group: "System",  section: "2 · The System",        objectives: 1,  blurb: "Every request that threw, with the route, the moment and the reason.", plain: "What has broken, for whom, and when.", job: "Run your account", icon: "trust" },
  { slug: "onboarding", name: "Onboarding",     group: "Account", section: "3 · The Places",        objectives: 10, blurb: "From arriving to taking a first piece of work.", plain: "How you joined, and what you told us.", job: "Run your account", icon: "onboarding" },
  { slug: "wire",       name: "The Wire",       group: "Public",  section: "3 · The Places",        objectives: 18, blurb: "A public feed. Every name carries its owner's confirmed work.", plain: "The public feed. Every name shows work other people confirmed.", job: "Talk to people", icon: "wire" },
  { slug: "work",       name: "My Work",        group: "Yours",   section: "3 · The Places",        objectives: 6,  blurb: "Every job taken, ordered by which deadline arrives first.", plain: "Everything you took on, soonest deadline first.", job: "Do the work", icon: "work", primary: true },
  /* §AE1 · the place where work is MADE, as distinct from the place where it is
     found or the place where it is done. It carries two jobs: cutting an
     objective into bricks or a block, and declaring what you will accept. */
  { slug: "make",       name: "Pantara Studio",   group: "Yours",   section: "3 · The Places",        objectives: 9,  blurb: "Start something new, or open something already running: the bench, your projects, the order they happen in and where the money is.", plain: "Start new work, or open a project you are already running.", job: "Find work", icon: "box" },
  { slug: "record",     name: "My Record",      group: "Yours",   section: "3 · The Places",        objectives: 7,  blurb: "A professional history a member cannot write.", plain: "Your history. You cannot write a word of it.", job: "Do the work", icon: "record" },
  { slug: "money",      name: "Money",          group: "Yours",   section: "3 · The Places",        objectives: 7,  blurb: "Owed, owing, settled and held, with one figure across all four.", plain: "Owed, owing, held and paid — in cash and in everything else.", job: "Get paid", icon: "money" },
  { slug: "inbox",      name: "The Inbox",      group: "Yours",   section: "3 · The Places",        objectives: 8,  blurb: "Private messaging. Rooms nobody sets up.", plain: "Private messages, and the rooms that build themselves.", job: "Talk to people", icon: "inbox", primary: true },
  { slug: "workroom",   name: "The Workroom",   group: "Yours",   section: "3 · The Places",        objectives: 16, blurb: "Every call attached to the piece of work it is about.", plain: "Your calls, filed against the job they were about.", job: "Talk to people", icon: "workroom" },
  { slug: "consensus",  name: "The Consensus",  group: "Market",  section: "3 · The Places",        objectives: 8,  blurb: "The whole market on one screen, and the questions it cannot answer.",
    /* ⛔ ROUND 17 · §Q7 · HIS WORDS, AND THEY HAD NEVER BEEN WRITTEN DOWN.
       "This is the tab where we have data across the platform for users to
       access, and make insightful decisions based on it." The old line —
       "What every kind of work costs and how fast it fills" — described the
       PRICE half and missed the point of the room, which is why the Board
       looked like it belonged somewhere else for three rounds. */
    plain: "Data across the platform, to read and to decide on.", job: "Know the market", icon: "consensus" },
  { slug: "network",    name: "The Network",    group: "Market",  section: "3 · The Places",        objectives: 22, blurb: "Who has worked with whom. A line only where both parties ticked it.", plain: "Who has worked with whom, and who could unblock you.", job: "Know the market", icon: "network" },
  { slug: "premium",    name: "Premium",        group: "Account", section: "3 · The Places",        objectives: 16, blurb: "Three plans. The free one is whole.", plain: "Three plans. The free one is whole.", job: "Run your account", icon: "premium" },
  { slug: "life",       name: "Pantara Life",   group: "Public",  section: "4 · SocialFi",          objectives: 14, blurb: "The personal side. Every typed line marked as unchecked.", plain: "The side of you that finished work cannot show.", job: "Belong somewhere", icon: "life" },
  { slug: "race",       name: "The Race",       group: "Market",  section: "4 · SocialFi",          objectives: 11, blurb: "Four boards. A position moves only when the other party ticks.", plain: "Four leaderboards. Only your counterparties can move you.", job: "Know the market", icon: "race" },
  { slug: "societies",  name: "The Societies",  group: "Public",  section: "5 · The Societies",     objectives: 14, blurb: "Closed groups with their own roster and their own door.", plain: "Closed rooms with their own door and their own work.", job: "Belong somewhere", icon: "societies" },
  /* §W · the two House places. They are in the table so the switcher, the
     finder and the manifest all know they exist; whether a member can OPEN
     them is decided by tier at the route, not by hiding them from the list —
     a locked door you can read is the whole point of the progression. */
  { slug: "seo",        name: "SEO & GEO",      group: "House",   section: "6 · House",             objectives: 14, blurb: "Your own figures, read by the Analyst and turned into jobs.", plain: "Where your business is invisible, and what to post about it.", job: "Know the market", icon: "consensus" },
  { slug: "flows",      name: "Pantara Flows",  group: "House",   section: "6 · House",             objectives: 16, blurb: "Build a run once, watch it execute, change it by dragging.", plain: "Automatic work: build it once and watch it run.", job: "Run your account", icon: "split" },
  /* ⛔ ROUND 18 · S14 · THE ONE DOOR HE HAS NOT GOT. There was no index of the
     projects you are IN — `/make` creates work and `/work` lists your own jobs,
     and a block was only ever reachable from a brick that happened to belong to
     one. **`objectives: 0` because SPEC.md numbers none of it**, and that is
     the honest figure: `TOTAL_OBJECTIVES` sums this column and a made-up number
     here would make the index claim more than the manifest holds. */
  { slug: "projects",   name: "My Projects",    group: "Work",    section: "1 · The Core Business", objectives: 0,  blurb: "Every block you are in, what it is waiting on, and when it lands.", plain: "Every project you are in, and what each is waiting on.", job: "Do the work", icon: "split" },
]  as const satisfies readonly Surface[];

/** ⛔ EVERY SLUG THE INDEX WILL ASK ABOUT, AS A TYPE. *One home — the array
 *  above — and anything keyed on it now has to be complete.* */
export type SurfaceSlug = (typeof SURFACES)[number]["slug"];

/* §Motion · not a place a member navigates to, so it is not in SURFACES — but
   it is seven numbered objectives in SPEC.md and seven rows in MANIFEST.tsv,
   and the index counts it so the three cannot disagree. */
export const NON_SURFACE_OBJECTIVES = 7;

export const GROUPS = ["Yours", "Market", "Public", "System", "Account"] as const;

/** The switcher groups surfaces by the job a person came to do, not by section. */
export const JOBS = [
  "Find work", "Do the work", "Get paid", "Talk to people",
  "Know the market", "Belong somewhere", "Run your account",
] as const;

/* ⛔ `as const` DROPS AN ABSENT OPTIONAL FIELD FROM THE TYPE, so `s.primary`
   no longer type-checks on the rows that do not carry it. *The runtime answer
   is identical; the narrowing is the point of the `as const`.* */
export const PRIMARY = SURFACES.filter((s) => "primary" in s && s.primary);
export const SURFACE_BY_SLUG = Object.fromEntries(SURFACES.map((s) => [s.slug, s]));
export const TOTAL_OBJECTIVES = SURFACES.reduce((s, x) => s + x.objectives, 0) + NON_SURFACE_OBJECTIVES;

/* ─── ROUND ELEVEN · B7 · ONE TITLE AND ONE DESCRIPTION PER PLACE ────────────

   ⛔ EVERY BROWSER TAB ON ALL EIGHTEEN PAGES READ "Pantara", WITH ONE
   DESCRIPTION. `src/app/layout.tsx` held the only `metadata` in the app, so a
   member with four tabs open had four tabs that could not be told apart, and
   every route served the same sentence to a crawler.

   ⛔ AND IT DERIVES FROM THIS TABLE RATHER THAN BEING WRITTEN AGAIN, WHICH IS
   THE WHOLE POINT. `④ FB6` found that the human description of each place
   **already exists three times and the three disagree** — one set in code
   rendering nowhere, one in the ⌘K overlay, one on the locked pages, with SEO
   & GEO describing itself three different ways. **A title fix that wrote an
   eighteenth-and-nineteenth string would have made a fourth set.** `plain` is
   the line this table already calls the one a stranger gets, so it is the one
   the tab carries. */
/* ─── ROUND 32 · P5 · THE DOORS, WHICH ARE NOT PLACES ───────────────────────

   ⛔ **FIVE PUBLIC PAGES ASKED FOR `pageMeta("welcome")` AND `welcome` IS NOT A
   SLUG IN `SURFACES`.** *So `pageMeta` took its `if (!s)` branch and returned
   `{ title: "Pantara" }` — five pages sharing one tab, and, because Next merges
   metadata field by field, all five inheriting the root layout's one
   description as well.* ⚑ **It failed SILENTLY by design, which is why nobody
   noticed for eleven rounds.**

   ⛔ **AND THE FIX IS NOT TO ADD THEM TO `SURFACES`.** *That table feeds the
   rail, the switcher, `findIndex()`, `MobileNav`, the map's live figures and
   `TOTAL_OBJECTIVES` — four new rows there is four new tiles in the member
   rail.* **A door is a page a stranger meets, not a place a member navigates
   to, and the two want different tables.**

   ⚑ **ONE HOME FOR THE STRINGS, WHICH IS ROUND ELEVEN'S WHOLE RULING.** *`FB6`
   found the human description of each place already existed three times and the
   three disagreed; writing new title strings per page would have made a fourth
   set. These are written ONCE, here, beside the places.*                    */
export interface Door { slug: string; name: string; plain: string }

export const DOORS: Door[] = [
  { slug: "welcome",  name: "Meet Pantara",       plain: "Ask anyone for anything. Do anything for anyone. Everyone sees how it went." },
  { slug: "enter",    name: "Sign in",            plain: "Your address and your password. A code comes back if you have lost either." },
  { slug: "forgot",   name: "Reset your password", plain: "A six-digit code goes to the address on the account, and a new password signs out every device." },
  { slug: "verify",   name: "Prove your address", plain: "The six-digit code that was sent when you joined. It is good for ten minutes and once." },
  { slug: "promises", name: "What Pantara promises", plain: "The terms this platform is used under, and what it holds about you." },
  { slug: "help",     name: "Get help",           plain: "The four things that go wrong most, and where each one is answered." },
];

export function pageMeta(slug: string) {
  /* ⛔ A DOOR FIRST, because a door's slug can never collide with a place's:
     `npm run front` asserts the six titles are distinguishable. */
  const d = DOORS.find((x) => x.slug === slug);
  if (d) return { title: `${d.name} · Pantara`, description: d.plain };
  const s = SURFACES.find((x) => x.slug === slug);
  if (!s) return { title: "Pantara" };
  /* ⚑ "Pantara Life · Pantara" is a tab that says the word twice. Three of the
     twenty places carry the product's name already. */
  const title = s.name.includes("Pantara") ? s.name : `${s.name} · Pantara`;
  return { title, description: s.plain };
}

/** ⛔ FB3 · the one plain line for a place, for a door to print. Same string
 *  the browser tab and the switcher carry — see `pageMeta` above. */
export function PLAIN(slug: string): string {
  return SURFACES.find((x) => x.slug === slug)?.plain ?? "";
}

/* ─── ROUND 20 · W1 · EVERY ROOM HAS A NAME ──────────────────────────────────

   ⛔ **DRIVEN: `/block/BL-0104`, `/block/BL-0299` AND `/venture/ostium` ALL
   SERVE `<title>Pantara</title>`.** *Four open projects are four identical
   browser tabs, and the member with the most work in the record is in
   seventeen.* **The brief's own sentence: "Four open projects are four browser
   tabs you can tell apart."**

   ⚑ **AND IT IS A CLASS, NOT THE STUDIO.** Every dynamic route in the tree has
   the same fault — a job, a person, a room, a call. Only `/evidence/[market]`
   ever got a `generateMetadata`, in round twelve, because that walk ends there
   and somebody was looking.

   ⛔ **SO THE NAME COMES FIRST AND THE PLACE SECOND, which is the opposite of
   what a tab usually does.** *A tab strip of seventeen entries reading
   "Pantara · …" truncates to seventeen copies of the word Pantara.* **The thing
   that distinguishes them goes at the front.**                                */

/** a dynamic room's tab: what it IS first, then where it lives.
 *  ⛔ `where` OVERRIDES THE PLACE'S OWN NAME, and two routes need it: a place
 *  called "My Record" is a lie above somebody else's record, and a pair page
 *  is not the Inbox even though it is reached from it. A tab that misnames
 *  where you are is worse than one that says nothing. */
export function roomMeta(name: string | null | undefined, place: string, where?: string) {
  if (!name) return pageMeta(place);
  const s = SURFACES.find((x) => x.slug === place);
  const label = where ?? s?.name ?? "Pantara";
  return {
    title: label.includes("Pantara") ? `${name} · ${label}` : `${name} · ${label} · Pantara`,
    description: s?.plain,
  };
}
