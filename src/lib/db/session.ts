/* ─── ROUND 21 · D4 · ONE FUNCTION ANSWERS "WHO IS THIS REQUEST" ────────────

   ⛔ **AND THE MOST IMPORTANT SENTENCE IN THIS ROUND IS THE ONE IT CANNOT FIX.**
   *`export const ME` is not a label — it is a key the record is GENERATED FROM.*
   `content.ts` uses it to decide which rooms you are in (`parties = [ME, other]`),
   which requests are addressed to you (`to: ME`), which jobs are yours to hand
   on or verify (`b.holder === ME`), which contract you are party to, and who
   appears in the meeting tables. **306 references.**

   > # ⚑ **SO SIGNING IN AS A SECOND MEMBER DOES NOT SHOW THEM THEIR OWN RECORD. IT SHOWS THEM INES'S RECORD WITH THEIR NAME ON THE RAIL.**
   > **That is a BOUNDARY, not a defect this round can fix** — generating a
   > second life for a second member is not a session change. **The round's job
   > is to make it TRUE ON SCREEN rather than to hide it**, and
   > `components/Protagonist.tsx` is that sentence.

   ⚑ **`viewer()` IS THE REQUEST'S ANSWER; `ME` REMAINS THE RECORD'S.** Every
   surface that needs to know who is looking asks this. Every surface still
   generated around one protagonist keeps using `ME` and says so.           */
import { sql } from "./pg";
import { noteRead } from "./reached";
import { now } from "../clock";
import { ME } from "../seed";

/* ⛔ RE-EXPORTED FROM `lib/public.ts`, WHERE IT LIVES. Declaring it here made
   the middleware import this module, which imports the spine, which imports
   `node:fs` — and the edge runtime 500s on it. */
import { COOKIE, isPublic } from "../public";
export { COOKIE };
export const TTL_DAYS = 30;

export interface Viewer {
  handle: string;
  id: string;
  /** ⛔ ROUND 25 · J3 · has the address on this account been proven. *An
   *  unverified account may READ and may not ACT, and an INVENTED member has no
   *  credential row at all — so `false` is the honest answer for all of them.* */
  verified: boolean;
}

/** ⛔ THE ONE RESOLVER. Null when there is no live session — which is a real
 *  state this round invents: before it, every request was Ines. */
export async function viewer(): Promise<Viewer | null> {
  /* ⛔ `next/headers` IS IMPORTED INSIDE THE FUNCTION, NOT AT THE TOP, AND THE
     REASON IS THE GATES. A module-level import makes this file unloadable
     outside a Next request — and `scripts/_base.mjs` must call `open()` to mint
     the session every browser context carries. **The one function that needs a
     request scopes its own import; the two that do not stay portable.** */
  const { cookies } = await import("next/headers");
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  /* ⛔ ROUND 25 · J1 · A DATABASE THAT CANNOT BE REACHED IS A VISITOR WITH NO
     SESSION, AND THE PRODUCT SAYS SO RATHER THAN SERVING A 500. *Driven: with
     `PANTARA_DB_DIR` pointing at nothing this line THREW, so every private
     route answered with a stack trace and the door never rendered.* **A
     stranger cannot be signed in when the thing that holds sessions is gone —
     that is not an error, it is the honest answer** — and `lib/db/reached.ts`
     is what puts it on screen. */
  let rows: { handle: string; id: string; expires_at: string; verified_at: string | null }[] = [];
  try {
    /* ⛔ ROUND 25 · J3 · AND WHETHER THE ADDRESS HAS BEEN PROVEN, in the same
       read. *An act needs it before every write — "an unverified account may
       READ and may not ACT" — and a second round trip per act to learn one
       boolean is a second round trip per act.* **An invented member has no
       credential row, so the left join gives them `null`, which is the honest
       answer for all 160-odd of them.** */
    rows = await sql<{ handle: string; id: string; expires_at: string; verified_at: string | null }>(
      `select m.label as handle, m.id::text as id, s.expires_at, c.verified_at
         from sessions s
         join members m on m.id = s.member_id
    left join credentials c on c.member_id = m.id
        where s.token = $1`, [token]);
    noteRead("the session", true);
  } catch (e) {
    noteRead("the session", false, e);
    return null;
  }
  const r = rows[0];
  if (!r) return null;
  /* ⚑ EXPIRY IS CHECKED ON THE READ, not swept by a job. A session table with
     a cleaner is a second system; a `where` clause is not. */
  /* ⛔ ROUND 30 · M1 · AGAINST THE REAL CLOCK. *This read `NOW`, the fixture
     pin, while `open()` below wrote `NOW + 30 days` — so the comparison was a
     constant false and **no session has ever expired**. A copied cookie was a
     permanent key to that account.* `lib/clock.ts` carries the whole finding. */
  if (Number(r.expires_at) < now()) return null;
  return { handle: r.handle, id: r.id, verified: r.verified_at !== null };
}

/* ─── ROUND 26 · K1 · THE HANDLE, AND THE FALLBACK HAS ONE HOME ────────────
   ⛔ **EVERY SURFACE WROTE `(await viewer())?.handle ?? ME`, WHICH IS CORRECT
   AND IS ALSO FIFTY FILES IMPORTING THE PROTAGONIST TO SPELL ONE FALLBACK.**
   *The ratchet counts FILES, so each of those reads as a surface still showing
   one seeded character's life — and the count could not fall on a page that had
   already been moved onto the session.*
   ⚑ **THE EXEMPTION ABOVE ALREADY SAYS THIS FILE "names it as the fallback when
   there is no session, which is the one honest use". THIS IS THAT SENTENCE MADE
   INTO A FUNCTION.** *A surface asks who is looking; it never learns the
   record's own answer, and it cannot accidentally use one for the other.*
   ⛔ *It is a fallback and not an answer: the middleware turns a request with no
   session round before it reaches a private page, so the `??` fires only where
   nothing is rendered to anybody.* */
export async function youAre(): Promise<string> {
  return handleOf(await viewer());
}

/** ⚑ THE SAME FALLBACK FOR A SURFACE THAT ALREADY HOLDS THE VIEWER — `/make`
 *  needs `who.id` to find a saved cut, and a second `viewer()` would be a
 *  second cookie read and a second query to learn a string it already has. */
export function handleOf(v: Viewer | null): string {
  return v?.handle ?? ME;
}

/** sign in as a member who exists. Returns the token to set as a cookie. */
export async function open(handle: string): Promise<string | null> {
  const m = await sql<{ id: string }>(`select id::text as id from members where label = $1`, [handle]);
  if (!m[0]) return null;
  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  await sql(`insert into sessions (token, member_id, created_at, expires_at) values ($1,$2,$3,$4)`,
    /* ⛔ ROUND 30 · M1 · and the row is stamped with the real clock too, so
       the thirty days the product promises are thirty real days. */
    [token, m[0].id, now(), now() + TTL_DAYS * 86400000]);
  return token;
}

/* ─── ROUND 25 · J5 · A COOKIE WITH NO ROW IS NOT A SESSION ────────────────
   > # ⛔ **THE MIDDLEWARE CHECKS FOR THE COOKIE AND NOT FOR THE ROW, DELIBERATELY** — it runs on the edge and the spine reads `node:fs`.
   > *That was harmless while nothing ever deleted a row. `J5` deletes one, and
   > `npm run out` found what it left behind in one press: **a copy of the token
   > still served a private page.***
   ⛔ **SO THE SECOND HALF OF THE CHECK LIVES WHERE THE DATABASE IS.** *One read
   per private request, in the layout, which is the only thing every private
   page shares.* **`close()`'s own argument — "a cookie-only sign-out leaves a
   live credential on whatever copied it" — is only true if something asks.** */
export async function stale(): Promise<boolean> {
  const { cookies, headers } = await import("next/headers");
  const jar = await cookies();
  if (!jar.get(COOKIE)) return false;
  /* ⛔ NOT ON A PUBLIC ROUTE, OR THE DOOR REDIRECTS TO ITSELF. *Driven:
     `ERR_TOO_MANY_REDIRECTS` on the first run, because `/welcome` is rendered
     by the same root layout.* **The path comes from the middleware, which is
     the only thing that sees it before the layout does.** */
  const path = (await headers()).get("x-pantara-path") ?? "";
  if (!path || isPublic(path)) return false;
  return (await viewer()) === null;
}

/** ⛔ SIGNING OUT DELETES THE ROW. A cookie-only sign-out leaves a live
 *  credential on whatever copied it — which is the whole reason this is a
 *  table and not a JWT. */
export async function close(token: string | undefined): Promise<void> {
  if (token) await sql(`delete from sessions where token = $1`, [token]);
}
