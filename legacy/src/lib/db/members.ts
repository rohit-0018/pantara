/* ─── ROUND 22 · E2 · ONE RESOLVER — THE MEMBER KNOWN BY THIS HANDLE ────────

   ⛔ **THE FAULT THIS EXISTS FOR, IN THE BRIEF'S OWN WORDS: "a member created by
   `E1` 404s on their own profile, and `E2`, `E4` and `E5` all terminate in
   `notFound()`."** *`MEMBER_BY_HANDLE` is built at module load from the
   GENERATED record.* **DRIVEN: it is read at 205 call sites across 70 files,
   not the 65 the brief priced — and every one of them is SYNCHRONOUS.**

   ── ⛔ THE DECISION, AND IT IS THE ONE THAT MAKES THE ROW POSSIBLE ─────────

   **The database TOPS UP the record's own map instead of replacing it.**
   `hydrate()` reads the members table and writes what it finds into the very
   objects those 205 call sites already read — `MEMBER_BY_HANDLE` and `MEMBERS`.
   **So a member who joined at the door resolves everywhere, and not one of the
   70 files is edited.**

   ⚑ **WHY NOT AN ASYNC `memberOf(handle)` AT 205 SITES.** *Because 205 sync
   reads inside components, helpers and pure functions cannot become awaits
   without rewriting the functions that hold them — `standingOf`, `mutuals`,
   `lensFeed` and forty others are pure and are called from inside render.*
   **That is a round of its own and it is not this one.** *The seam closes the
   day the record stops being generated; until then the fixture is the seed and
   the table is the truth on top of it.*

   ⛔ **WHAT IT COSTS, NAMED RATHER THAN DISCOVERED.**
   - **It mutates a module export.** Deliberate, one file does it, and it is
     idempotent: the same row written twice produces the same member.
   - **It is per PROCESS.** One dev server is one process and this is exact;
     behind several workers a member created on one is unseen by another until
     its next hydrate. ⚑ **`refreshMembers()` is called by every write path in
     this round, and the day production has more than one process the answer is
     a TTL or a channel, not a bigger cache.**
   - ⛔ **IT NEVER TOUCHES THE FIXTURE'S HASH.** `npm run seed` imports
     `src/lib/seed.ts` under plain Node with no database, so the record it
     digests is the generated one. *A hydrate that moved the seed lock would be
     the re-roll landmine wearing a feature's clothes.*                     */
import { sql } from "./pg";
import { overlay } from "./overlay";
import { MEMBER_BY_HANDLE, ACTIVE } from "../seed";
import { hash } from "../rng";
import { NOW } from "../taxonomy";
import { toConsent } from "../answers";
import { JOINED, REAL } from "../joined";
import type { Consent, Member, DomainId, EntityKind, Registration } from "../types";

type Row = {
  label: string; name: string | null; kind: string | null; bio: string | null;
  domains: DomainId[] | null; capital: string | null;
  /* ⛔ `0007` ADDED THESE AND THIS ROW TYPE DID NOT KNOW. The write path stored
     them, the API answered 200, and the reader built the member with
     `location: ""` — so the edit was accepted and never read back. **The gate
     said "the edit is gone after a reload" about two fields, and one of them
     really was gone: a column the resolver does not select is a column the
     product does not have.** */
  location: string | null; jurisdiction: string | null;
  consent: Consent | null; joined_at: string | number | null;
  /* ⛔ ROUND 28 · L4 · FROM `credentials`, NOT FROM `members`. *A proven address
     is the trust score's first ground and there is no column for it here —
     `0015_credentials.sql`'s own ruling is that the ABSENCE of that row is the
     boundary between real and invented, so a nullable column on `members` would
     have made the boundary a value somebody could set by accident.*
     ⚑ **A LEFT JOIN, so a member with no credential row still resolves** —
     which is every one of the 160-odd generated members, and `null` is their
     honest answer. */
  address_proven: string | number | null;
  /** ⛔ ROUND 40 · N5 · WHETHER A SIGN-IN CREDENTIAL ROW EXISTS AT ALL.
   *  *Distinct from `address_proven`, which is null for a member who joined and
   *  has not entered their code yet — that member is REAL and unverified.*
   *  **The absence of the ROW is round 25's boundary between real and
   *  invented, and this is the only column that reads it.** */
  has_credential: boolean | null;
  /* ⛔ ROUND 29 · N2 · AND THE TIER, WHICH `0025_tier.sql` FINALLY GAVE A HOME.
     *Two acts filtered on `m.tier` against a column that did not exist —
     Postgres `42703`, HTTP 500 — while `isHouse()` read the fixture map. One
     word, two questions.* **Selected here so the page's gate and the act's
     gate read the same fact.** */
  tier: string | null;
};

/** ⛔ A MEMBER WHO HAS ONLY EVER ANSWERED THE DOOR. Everything not asked is
 *  EMPTY or REFUSED — never a flattering default. `identityVerified` false is
 *  the truthful answer and it is also `E5`'s subject: what is locked, and what
 *  would unlock it. */
function fromRow(r: Row): Member {
  return {
    handle: r.label,
    name: r.name ?? `@${r.label}`,
    kind: (r.kind === "organisation" ? "organisation" : "person") as EntityKind,
    hue: hash(r.label) % 360,
    face: hash(r.label + "f") % 12,
    bio: r.bio ?? "",
    domains: r.domains ?? [],
    capital: (r.capital as Member["capital"]) ?? "none",
    joinedAt: r.joined_at != null ? Number(r.joined_at) : NOW,
    identityVerified: false,
    entityVerified: false,
    /* ⛔ ROUND 28 · L4 · THE ONE PROOF A MEMBER AT THE DOOR CAN HAVE. *Undefined
       until the code from their inbox is entered — which is why the trust score
       of an account that has only just joined is `0`, with nothing subtracted
       to make it so.* */
    addressProven: r.address_proven != null ? Number(r.address_proven) : undefined,
    /* ⛔ ROUND 39 · N2 · THIS WAS `credentials: []`, HARDCODED, FOR EVERY
       ACCOUNT THAT WALKED IN. *So a real member could not have a registration
       at all — while the take-refusal on a licensed field told them its way out
       was "a registered credential on your profile".* **The product's own
       instruction pointed at something no member in it could do.**
       ⛑ *Filled from `member_registrations` by the loader below, which is where
       the join lives; this is the empty start it overlays.* */
    registrations: [],
    location: r.location ?? "",
    jurisdiction: r.jurisdiction ?? "",
    /* ⛔ THE COLUMN HOLDS A `Consent`, NOT THE LABELS A MEMBER PRESSED. The
       first version of this line ran `toConsent()` over it a second time —
       `toConsent` reads `{record, card, contact}` LABELS, so the stored enums
       matched nothing and every member came back private/private/nobody.
       **The gate found it: "the three visibility answers read 0 times, not 3."**
       ⚑ *A translation applied twice is not a translation; `lib/answers.ts`
       turns what a member SAW into what the record STORES, once, at the door.* */
    consent: r.consent ?? toConsent({}),
    personal: null,
    /* ⛔ ROUND 29 · N2 · FROM THE COLUMN, AND `standard` ONLY WHEN IT IS NULL.
       *This line was the literal `"standard"` — correct for a member who had
       just walked in, and wrong for every seeded member the table describes.* */
    tier: (r.tier === "operator" || r.tier === "house" ? r.tier : "standard") as Member["tier"],
  };
}

/* ⚑ THE SET LIVES IN `lib/joined.ts`, WHICH IMPORTS NOTHING — `lib/match.ts`
   needs it and is reached from client components, and this file is the spine.
   Re-exported so a server caller has one import. */
export { JOINED, REAL };

/* ⛔ THE CACHE IS ON THE PROCESS FOR THE SAME REASON THE SET IS — see
   `lib/joined.ts`. A route handler and a page are two bundles and two copies of
   this module; `refreshMembers()` in one must be seen by `hydrate()` in the
   other, or a member exists in the table and in nobody's map. */

/** a write path calls this and the next read sees it. */


async function load(): Promise<void> {
  const rows = await sql<Row>(
    `select m.label, m.name, m.kind, m.bio, m.domains, m.capital, m.consent,
            m.joined_at, m.location, m.jurisdiction,
            m.tier,
            c.verified_at::text as address_proven,
            (c.member_id is not null) as has_credential
       from members m left join credentials c on c.member_id = m.id`);

  /* ─── ⛔ ROUND 39 · N2 · WHAT THE MEMBER PUT THERE, AND WHO CONFIRMED IT ───

     ⛒ **A SECOND STATEMENT RATHER THAN A JOIN, because a member may have more
     than one.** *Folding it into the query above would multiply every member
     row by their registrations and the overlay loop would run more than once
     per member — which is how a count doubles quietly.*
     ⚑ **It is one round trip for the whole table**, keyed by handle, and the
     table is small by construction: nothing in this product writes a second
     one for the same number (`member_registrations_once`). */
  const regs = await sql<{ label: string; field: string; number: string; declared_at: string; confirmed_at: string | null }>(
    `select m.label, r.field, r.number, r.declared_at::text, r.confirmed_at::text
       from member_registrations r join members m on m.id = r.member_id
      order by r.declared_at asc`).catch(() => []);
  /* ⛔ ROUND 40 · N5 · AND WHO IS REAL, FROM THE SAME QUERY. *Rebuilt rather
     than added to, so a credential deleted between hydrates stops counting.* */
  REAL.clear();
  for (const r of rows) if (r.has_credential) REAL.add(r.label);

  const byHandle = new Map<string, Registration[]>();
  for (const r of regs)
    (byHandle.get(r.label) ?? byHandle.set(r.label, []).get(r.label)!).push({
      number: r.number, field: r.field,
      declaredAt: Number(r.declared_at),
      /* ⛔ NULL IS THE NORMAL STATE. *Nothing in this product writes
         `confirmed_at`, and his ruling is what that implements: recorded,
         shown, opening nothing.* */
      confirmedAt: r.confirmed_at != null ? Number(r.confirmed_at) : null,
    });
  for (const r of rows) {
    const had = MEMBER_BY_HANDLE[r.label];
    if (!had) {
      /* ─── ⛔ RESOLVABLE, AND NOT IN THE POPULATION. THE GATE TAUGHT ME THIS ──
         The first version pushed the new member into `MEMBERS` as well, so
         "all 66 of them" and the network's census would move together.
         **`npm run job` failed on `/record/bea/followers`: declared 53,
         rendered 57.** *The social graph is DERIVED over `MEMBERS`, so five
         members who joined at a door became five followers of somebody they
         have never heard of.*
         ⚑ **AND THEIR OWN CONSENT ALREADY SAID SO: `shownInNetwork` defaults to
         false, because in this record silence is refusal.** A member who has
         done nothing is resolvable by handle everywhere and appears in a
         derived population when something real puts them there. *That is `E5`'s
         subject — what is not yours yet, and what would make it yours.* */
      const m = fromRow(r);
      /* ⛔ ROUND 39 · N2 · AND A MEMBER WHO WALKED IN CAN NOW CARRY ONE. */
      m.registrations = byHandle.get(r.label) ?? [];
      MEMBER_BY_HANDLE[r.label] = m;
      JOINED.add(r.label);
      continue;
    }
    /* ⚑ A SEEDED MEMBER WHO HAS CHANGED SOMETHING. Only the columns that are
       NOT NULL overlay the fixture — a null means "ask the record", which is
       what makes the 65 invented members keep working while they are here. */
    if (r.name != null) had.name = r.name;
    if (r.kind != null) had.kind = (r.kind === "organisation" ? "organisation" : "person");
    if (r.bio != null) had.bio = r.bio;
    if (r.domains != null) had.domains = r.domains;
    if (r.capital != null) had.capital = r.capital as Member["capital"];
    if (r.location != null) had.location = r.location;
    if (r.jurisdiction != null) had.jurisdiction = r.jurisdiction;
    if (r.consent != null) had.consent = r.consent;
    /* ⛔ AND THE PROOF, WHICH A SEEDED MEMBER CAN NEVER HAVE. *A `null` here is
       not "ask the record" — the record has no such field — it is the answer.
       Assigned unconditionally so a revoked verification is read back as one
       rather than lingering from an earlier hydrate.* */
    had.addressProven = r.address_proven != null ? Number(r.address_proven) : undefined;
    /* ⛔ ROUND 29 · N2 · AND THE TIER, WHICH IS THE POINT OF THE COLUMN. *The
       fixture is the seed and the table is the truth on top of it — so a tier
       changed in the database is the tier every `isHouse()` in the product
       reads.* */
    if (r.tier != null) had.tier = (r.tier === "operator" || r.tier === "house" ? r.tier : "standard") as Member["tier"];
    /* ⛔ ROUND 39 · N2 · AND WHAT THEY DECLARED, WHICH THE TABLE OWNS OUTRIGHT.
       *Unlike the columns above, an empty result is not "ask the fixture" — a
       seeded member's registrations come from the fixture and a real member's
       come from here, and a member who has declared none has none.*
       ⛑ **So it is appended to whatever the fixture dealt rather than replacing
       it**, which keeps the 15 seeded claims exactly where they were while a
       real member's own claim lands on the same list. */
    const mine = byHandle.get(r.label);
    if (mine) had.registrations = [...had.registrations.filter((x) => !mine.some((y) => y.number === x.number)), ...mine];
  }

  /* ─── ⛔ ROUND 37 · N3 · AND A REAL EVENT PUTS THEM IN THE CENSUSES ────────

     > # ⛔ **`ACTIVE` IS WHAT TEN CALL SITES ACROSS NINE FILES COUNT WHEN THEY SAY "the people on this platform".**
     > *The front page's "with a record", the societies page's per-member
     > counts, the network's "people with no line yet", `/life/[handle]`'s
     > clearing bar, `race.ts`'s ranked and unranked, `places.ts`, `content.ts`,
     > `network.ts`'s verticals, `WorkActs`' candidates.* **A member who joined
     > at the door entered none of them.**

     ⛔ **AND THIS PUSHES INTO `ACTIVE` AND NEVER INTO `MEMBERS`, WHICH IS THE
     WHOLE OF THE FIX AND THE WHOLE OF THE LAST ATTEMPT'S FAILURE.** *The note
     above records what happened when a first version pushed into `MEMBERS`:
     `npm run job` went red on `/record/bea/followers` — declared 53, rendered
     57 — because `social.ts` DERIVES the follower graph over `MEMBERS`, so five
     people who answered a door became followers of somebody they had never
     heard of.* **`ACTIVE` is `MEMBERS.filter(...)`, a separate array, and
     `social.ts` reads `MEMBERS`: so a census can see them without a single
     edge being invented.**

     ⛒ **TWO CONDITIONS, AND SILENCE IS REFUSAL.** *`shownInNetwork` defaults to
     FALSE for a member who has only answered the door — so a member who
     consented to nothing appears nowhere, which is correct and not a bug.*
     **And they must have DONE something: the row's END is "counted where they
     actually did something", not "counted for existing".**

     ⚑ **IT IS `lib/db/societies.ts`'s PATTERN, WHICH THE ROW SAYS TO READ FIRST**
     — a real join is pushed into the derived population it belongs in, keyed on
     what is already there so a second hydrate adds nothing. */
  const did = await sql<{ label: string }>(
    `select distinct m.label
       from members m
       join credentials c on c.member_id = m.id
      where exists (select 1 from jobs j where j.issuer = m.id or j.holder = m.id)
         or exists (select 1 from society_members sm where sm.member_id = m.id)`).catch(() => []);
  const already = new Set(ACTIVE.map((m) => m.handle));
  for (const r of did) {
    if (already.has(r.label)) continue;
    const m = MEMBER_BY_HANDLE[r.label];
    /* ⛔ THEIR OWN TERMS. A member who has not said yes is not counted. */
    if (!m || m.removed || !m.consent?.shownInNetwork) continue;
    ACTIVE.push(m);
    already.add(r.label);
  }
}

/** ⛔ AWAIT THIS BEFORE READING A MEMBER YOU DID NOT GENERATE. It is cheap,
 *  idempotent, and it never throws: if the database cannot be reached the
 *  generated record stands on its own, which is the ruling `D3` took for the
 *  Wire and `E1` took for the door. */
/* ⛔ ROUND 23 · G6 · THE CACHE RULE IS `lib/db/overlay.ts`'s. *It used to be
   four lines here and four identical lines in `db/jobs.ts`, and both carried
   the same defect: a flag on `globalThis` claiming a MUTATION had been applied
   to a module copy it could not see.* */
const O = overlay("members", load);
export const hydrate = O.hydrate;
/** every act that changes a member calls this, and the next read sees it. */
export const refreshMembers = O.refresh;

/** the resolver, for a caller that wants to say what it is doing. */
export function memberOf(handle: string): Member | undefined {
  return MEMBER_BY_HANDLE[handle];
}
