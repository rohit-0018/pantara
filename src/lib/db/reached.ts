/* ─── ROUND 25 · J1 · WHAT COULD NOT BE READ, AND WHAT STOOD IN FOR IT ──────

   > # ⛔ **A SILENT FALLBACK IS A BUG WITH A PRESS RELEASE, AND THIS BUILD HAS WRITTEN THAT SENTENCE THREE TIMES WITHOUT ENFORCING IT.**
   > *`FOUND-NOT-FIXED` said it twice; `ROUND-23` §① found the third — a column
   > appended to a migration that had already run made every read of the jobs
   > table throw for most of a round, and the product served perfect pages from
   > the generated record the whole time.*

   ⛔ **THE FALLBACK IS RIGHT AND IT HAS TO SAY SO.** *`D3` ruled it for the Wire
   and `E1` for the door: if the database cannot be reached the generated record
   stands, and the product does not go down because a column is missing.*
   **What was missing is the second half — naming what it fell back FROM, on
   screen, where a member can see it.**

   ⚑ **IT IS A STATE, NOT A LOG.** *A source that failed and then succeeded is no
   longer falling back, so this records the LAST outcome per source rather than
   accumulating.* **A ledger that only ever grows would put a permanent warning
   on the product the first time anything hiccupped.**

   ⛑ *On `globalThis` for the reason `lib/joined.ts` spells out: a route handler
   and a page are two bundles and two copies of a module.*                    */

type Ledger = { fell: Record<string, string> };
const G = globalThis as unknown as { __pantara_reached?: Ledger };
const L: Ledger = (G.__pantara_reached ??= { fell: {} });

/* ─── ⛔ ROUND 38 · N5 · THE REDACTION IS IN THE STORED RECORD ──────────────

   > # ⛔ **`FellBack` PRINTED THE DATABASE'S OWN WORDS TO EVERY MEMBER ON EVERY SURFACE THAT MOUNTS `Shell`.**
   > *And `.slice(0, 160)` was not a redaction — the row says it plainly: a
   > truncated Postgres message is still a Postgres message, and a PGlite
   > failure carries `PANTARA_DB_DIR`, a filesystem path, straight into it.*

   ⛔ **THE OPENED REFERENCE ANSWERS WHERE, AND IT IS NOT AT THE DISPLAY: the
   log redacts the identifier IN THE STORED RECORD.** *So the raw string never
   enters this ledger at all, and no future reader of `fellBack()` can leak what
   was never kept.* **A rule enforced at one call site is a rule the next call
   site forgets.**

   ⚑ **AND IT IS A CLOSED SET OF SENTENCES, WHICH IS `rowWords()`'s PRECEDENT
   ONE TYPE OVER** — *that function turns `posts.likes[p105,ferrous]` into a
   sentence for the same reason.* **What a member needs is what it means for
   what they are looking at; what they cannot use is the column name.**

   ⛔ **AND THE PERSON WHO CAN FIX IT STILL GETS EVERY CHARACTER.** *`console.error`
   on the server, where a member is not — and it is the only channel left when
   the thing that failed IS the store, which is why this cannot write a `faults`
   row: that would need the database this is reporting the loss of.* ⚑ *`/api/health`
   says `store: false` in the same breath, so the operator is not relying on a
   terminal alone.*                                                          */
const SAYS_WHAT_IT_MEANS: [RegExp, string][] = [
  [/econnrefused|could not connect|connection refused|connect timed out/i, "the database did not answer"],
  [/timeout|timed out|etimedout/i, "the database took too long to answer"],
  [/does not exist|no such (table|column|relation)|undefined (table|column)/i, "the database is not the shape this build expects"],
  [/permission denied|not authori[sz]ed|role .* does not exist/i, "this build is not allowed to read it"],
  [/is empty|no rows/i, "the database answered and had nothing in it"],
  [/lock|single[- ]writer|already in use/i, "something else is holding the database open"],
];

/** every read that may fall back to the generated record says how it went. */
export function noteRead(source: string, ok: boolean, why?: unknown): void {
  if (ok) { delete L.fell[source]; return; }
  const said = why instanceof Error ? why.message : String(why ?? "the database could not be reached");
  /* ⛔ THE RAW STRING GOES WHERE A MEMBER IS NOT, AND NOWHERE ELSE. */
  if (typeof window === "undefined") console.error(`[pantara] ${source} fell back:`, said);
  L.fell[source] = (SAYS_WHAT_IT_MEANS.find(([re]) => re.test(said)) ?? [, "the database refused the read"])[1]!;
}

/** what is standing in for the database right now, if anything. */
export function fellBack(): { source: string; why: string }[] {
  return Object.entries(L.fell).map(([source, why]) => ({ source, why }));
}

/** ⛔ FOR A GATE THAT INJURES THE DATABASE AND WANTS A CLEAN SLATE AFTERWARDS. */
export function forgetFallbacks(): void { L.fell = {}; }

/* ⛔ AND `reachable()` IS NOT IN THIS FILE, WHICH COST A BUILD.
   *`components/FellBack.tsx` imports this module and `Shell` imports that, so
   this file is reachable from a CLIENT chunk — and a `reachable()` here pulled
   `db/pg.ts` and `node:fs` into it.* **Turbopack failed the production build
   outright: "the chunking context does not support external modules (request:
   node:fs)".** ⚑ *`npm run dev` had been green on it for twenty minutes, which
   is the whole argument for `npm run ships`: the mode that ships is a different
   mode.* **It lives in `db/pg.ts`, beside the connection it tests.**          */
