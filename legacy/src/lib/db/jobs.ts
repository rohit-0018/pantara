/* ─── ROUND 23 · G3 · THE JOB THE MEMBER MOVED, READ BACK ───────────────────

   ⛔ **STEP ⑤ OF THE TEMPLATE, AND IT IS THE HALF THAT MAKES A SLICE A
   FEATURE: "where it appears afterwards. If nowhere, the slice is not built."**
   *`takeJob` writes `holder` and `state` into the table; `BRICK_BY_CODE` is
   built at module load from the generated record and is read by 80 files.*
   **Without this, a member takes a job and every surface still says it is
   open** — a write nobody can see, which the template calls a leak.

   ⚑ **IT IS `lib/db/members.ts`'s SHAPE, NARROWER.** Only jobs a member has
   MOVED are overlaid — `moved_at is not null` — so the query is small, the
   fixture is untouched for the other 1,460, and the generated record stays the
   seed rather than becoming a second source of truth.

   ⛔ **AND IT NEVER TOUCHES THE FIXTURE'S HASH.** `npm run seed` imports
   `seed.ts` under plain Node with no database. */
import { sql } from "./pg";
import { overlay } from "./overlay";
import { BRICKS, BRICK_BY_CODE } from "../seed";
import { NOW } from "../taxonomy";
import { ASSET_LABEL, type AssetKind, type Brick, type DomainId, type PaymentTiming } from "../types";

type Row = {
  label: string; state: string; holder: string | null; moved_at: string | number;
  issuer: string | null; domain: string | null; type_code: string | null; title: string | null;
  brief: string | null; price: string | number | null; timing: string | null;
  upfront: number | null; deadline: string | number | null; posted_at: string | number | null;
  visibility: string | null;
  /** ⛔ ROUND 28 · L1 · what it pays in — one of the eight, defaulted to cash. */
  kind: string | null;
  /** ⛔ ROUND 36 · N4 · the order its issuer chose, in brick codes. */
  depends_on: string[] | null;
};

/** ⛔ ROUND 23 · G5 · THE JOBS A MEMBER POSTED, WHICH THE RECORD HAS NEVER
 *  HEARD OF. *`E2` learned the opposite lesson about members — resolvable, and
 *  NOT in the derived population — and a posted job is the case where the
 *  population IS the point:* **"a member posts a job from the Workshop and
 *  somebody else finds it in the Market."** *So these go into `BRICKS` as well,
 *  and every gate that counts the market counts them.* */
export const POSTED = new Set<string>();


async function load(): Promise<void> {
  const rows = await sql<Row>(`
    select j.label, j.state, m.label as holder, j.moved_at, mi.label as issuer,
           j.domain, j.type_code, j.title, j.brief, j.price, j.timing, j.upfront,
           j.deadline, j.posted_at, j.visibility, j.kind, j.depends_on
      from jobs j
 left join members m  on m.id  = j.holder
 left join members mi on mi.id = j.issuer
     where j.moved_at is not null`);
  for (const r of rows) {
    const b: Brick | undefined = BRICK_BY_CODE[r.label];
    if (b) {
      b.state = r.state as Brick["state"];
      b.holder = r.holder;
      /* ⛔ ROUND 23 · G6 · and what the issuer re-scoped. A null means the
         generator's own answer still stands. */
      if (r.visibility) b.visibility = r.visibility as Brick["visibility"];
      /* ⛔ ROUND 23 · G6 · AND THE MOMENT, OR THE GANTT CANNOT DRAW THE THING
         THAT JUST HAPPENED. *A member took a job through the Studio, the state
         changed on every surface that reads it — and the chart stayed
         identical, because every figure on it hangs off `claimedAt` and
         nothing wrote one.*

         ⛔ **`moved_at` IS THE WALL CLOCK AND THIS PRODUCT'S PRESENT IS NOT.**
         `taxonomy.ts`'s `NOW` is pinned and runs days behind; an unclamped
         stamp puts the claim in the chart's future and `ran` comes back
         NEGATIVE. *Round twenty's own rule, from the other side: a figure
         driven with the real clock disagrees with the product by exactly the
         age of the pinned one.* **So a thing done now happened at `NOW`.**

         ⚑ AND THEY ARE DERIVED FROM THE STATE, NEVER ACCUMULATED — a job
         handed back is open, nobody holds it, and a bar drawn from the
         previous holder's claim would be a fact about somebody who left. */
      const moment = Math.min(NOW, Number(r.moved_at));
      const started = ["held", "delivered", "verified", "settled", "disputed"].includes(r.state);
      const handed = ["delivered", "verified", "settled", "disputed"].includes(r.state);
      b.claimedAt = started ? (b.claimedAt ?? moment) : undefined;
      b.deliveredAt = handed ? (b.deliveredAt ?? moment) : undefined;
      continue;
    }
    /* ⛔ A JOB THE RECORD NEVER HAD — a member posted it. Everything it carries
       is what they decided; everything it does not is empty rather than
       invented. *`ROUND-3 §6`: a figure with no input is not an explanation.* */
    if (!r.domain || !r.issuer) continue;
    /* ⛔ ROUND 28 · L1 · READ ONCE. See the note below. */
    const paysIn = (r.kind ?? "cash") as AssetKind;
    const made: Brick = {
      code: r.label, typeCode: r.type_code ?? "", domain: r.domain as DomainId,
      title: r.title ?? r.label, brief: r.brief ?? "",
      state: r.state as Brick["state"], issuer: r.issuer, holder: r.holder,
      approvals: {}, venture: null, society: null,
      visibility: (r.visibility ?? "public") as Brick["visibility"],
      postedAt: Number(r.posted_at ?? r.moved_at), deadline: Number(r.deadline ?? 0),
      /* ⛔ ROUND 28 · L1 · READ BACK FROM STORAGE, NOT STAMPED. *This line was
         `kind: "cash"` on every member-posted row — so a member could declare
         exactly one of the eight asset kinds by posting, and the declaration
         that looked like a record was a browser key.*
         ⚑ **THE NOTE NAMES THE KIND AND DOES NOT SAY "held".** *`L1`'s own
         trap: `held` already means two things — a `BrickState` and an escrow
         figure — and a third on the same table is one typo from a silent wrong
         number.* **"Nothing is committed" is the third word, and it is not
         `/money/[view]`'s "Held in escrow" either.** */
      /* ⛔ ONE SOURCE FOR THE KIND AND FOR THE SENTENCE ABOUT IT. *The first
         version read `r.kind` twice — once into the field and once into the
         note — and `npm run kind`'s injury proved the cost: stamping `cash`
         back into the FIELD left the note still saying "in equity", so the page
         disagreed with itself and one of the gate's assertions still passed.*
         **A value and the sentence describing it are one read or they are two
         facts.** */
      consideration: [{
        kind: paysIn, gbp: Number(r.price ?? 0),
        note: Number(r.price ?? 0) > 0
          ? `Stated at posting, in ${ASSET_LABEL[paysIn].toLowerCase()}. Nothing is committed — no escrow exists yet.`
          : "Unpriced at posting: this type has settled under three times, so the market prices it.",
        when: (r.timing ?? "on-delivery") as PaymentTiming,
      }],
      criteria: [], jurisdiction: "England and Wales", transferable: false,
      opens: 0, watchers: 0, block: null,
      /* ⛔ ROUND 36 · N4 · READ BACK, NOT STAMPED EMPTY. *This line was
         `dependsOn: []` while `agreeCut` had the member's chosen ordering in
         scope and wrote none of it — so every surface that draws readiness,
         depth, what a late job holds up and how long a block takes read an
         empty graph for every job a member has ever posted.* **The eleven
         readers were right; they were reading a record that had been emptied on
         the way in.** */
      dependsOn: r.depends_on ?? [],
    };
    BRICK_BY_CODE[r.label] = made;
    BRICKS.push(made);
    POSTED.add(r.label);
  }
}

/* ⛔ ROUND 23 · G6 · THE CACHE RULE IS `lib/db/overlay.ts`'s AND IT IS NOT
   RESTATED HERE. *The version is shared across bundles; the applied promise is
   this module's own, because what it records is a mutation of THIS copy of the
   record.* */
const O = overlay("jobs", load);
/** every act that moves a job calls this, and the next read sees it. */
export const refreshJobs = O.refresh;
export const hydrateJobs = O.hydrate;
