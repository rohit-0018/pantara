/* ─── ROUND 21 · D4 · THE PUBLIC SET — ONE FILE, ONE LIST ───────────────────

   ⛔ **EVERY ROUTE REQUIRES A SESSION AND A REQUEST WITHOUT ONE GOES TO THE
   FRONT DOOR — EXCEPT THIS CLOSED SET.** *One rule and one list, in one file
   the resolver reads.* **Never a per-route judgement: a per-route decision is
   how a public set becomes an accident.**

   > ⛔ **AND WITHOUT THIS LIST THE ROW BREAKS THE FRONT DOOR ON THE DAY IT
   > LANDS.** *"No exceptions" was the brief's own words and it is wrong.*
   > **Driven: `/onboarding` is `force-dynamic` and ALL FOUR links to it are on
   > the front door** — `welcome/page.tsx:194` and `:497`, `Canvas.tsx:152` and
   > `:313`, and `Canvas` is mounted only on `welcome`. **A signed-out visitor
   > presses *Join*, `/onboarding` finds no session, and the rule sends them
   > back to the page they just left.**

   ⚑ **THE SET IS FOUR THINGS: the front door · the join funnel · the sign-in
   act · the handle-availability check.** *Nothing else.*                    */

/* ⛔ THE COOKIE NAME LIVES HERE, NOT IN `db/session.ts`, AND THE REASON IS A
   500 I SHIPPED FOR NINETY SECONDS. The middleware imported `COOKIE` from the
   session module, which imports the spine, which imports `node:fs` — and the
   edge runtime cannot load it: *"Failed to load external module node:fs."*
   **My own comment two lines above the import said middleware runs where
   PGlite cannot go, and then the import reached it anyway.**
   ⚑ **THIS FILE IMPORTS NOTHING.** That is what makes it safe to read from the
   edge, and it is why the list and the name share it. */
export const COOKIE = "pantara.session";

/** reachable by a person who is not yet anybody. */
export const PUBLIC = [
  /* ⛔ ROUND 32 · P5 · THE LINK PREVIEW, AND IT IS THE SAME FAULT AS THE DOOR'S
     SEVENTY-EIGHT ANCHORS POINTING AT A REDIRECT. *A chat client fetching a
     preview has no cookie by definition — driven,
     `GET /opengraph-image` answered **307** — so the image would never have
     rendered for anybody, on any platform, and the forwarded invite link his
     ruling rests on would still have previewed as one word.*
     ⚑ **ONE ENTRY, NOT TWO.** *Next derives `twitter:image` from this same file
     when `twitter.card` is declared — driven, the served HTML carries both tags
     from one route. A `/twitter-image` entry here was a path nothing serves,
     and `npm run front` said so.* */
  "/opengraph-image",
  /* ⛔ ROUND 31 · P5 · AND THE STATUS ROUTE. *A status endpoint behind a session
     is a status endpoint that cannot be polled by the thing that restarts the
     product.* ⚑ **It carries no member content and no figures — three booleans,
     two counts and a list of what is missing.** */
  "/api/health",
  "/welcome",      // the front door
  "/onboarding",   // the join funnel — four links, all of them on the door
  "/enter",        // the sign-in act
  /* ⛔ ROUND 25 · J4 · the door POSTS here, cookieless by definition. `E1`:
     a POST to a route this list has not been told about is redirected to the
     front door, which returns 200 — so the caller believes it worked. */
  "/api/signin",   // the credential, checked
  "/api/handle",   // the handle-availability check
  /* ⛔ ROUND 22 · E1 · THE ACT ITSELF, AND IT WAS MISSING BECAUSE IT DID NOT
     EXIST WHEN THIS LIST WAS WRITTEN. `D4` named four routes: the front door,
     the funnel, the sign-in act and the handle check — **and the act that turns
     a visitor into a member was a plain link at the time, so there was nothing
     to name.**
     ⚑ **DRIVEN, AND IT FAILED IN THE WORST AVAILABLE WAY: a cookieless POST was
     REDIRECTED to `/welcome`, which returns 200 — so `fetch` reported `ok`, the
     funnel believed it had made a member, and it navigated to a record that did
     not exist.** *A redirect is not a refusal, and a 200 is not a yes.* */
  "/api/join",     // the act that makes a member — a visitor is the only caller
  /* ⛔ ROUND 27 · K1 · A PERSON WHO HAS FORGOTTEN THEIR PASSWORD IS, TO THIS
     PRODUCT, A STRANGER. *They have no session and cannot get one; that is the
     state the whole row exists for.* **Both halves are public and both are rate
     limited — `lib/db/limit.ts` — because a public door with no cap on a
     product holding money is the thing `K5` is named for.** */
  "/forgot",       // the surface: ask, then type the code and a new password
  "/api/forgot",   // ask for a code
  "/api/reset",    // spend it, set the password, end every session
  /* ⛔ ROUND 27 · K4 · A PERSON DECIDING WHETHER TO JOIN READS THE TERMS
     BEFORE THEY JOIN, NOT AFTER. *A promises page behind a session is a
     promises page for people who have already agreed to it.* */
  "/promises",     // what this platform promises, and what it holds
  /* ⛔ ROUND 30 · M2 · THE DELIBERATE THROW, PUBLIC SO A GATE CAN REACH IT
     WITHOUT A SESSION. *It renders nothing and throws only when asked; the
     alternative is a gate that must sign in before it can prove the error page
     works, which is one more thing that can fail while proving it.*
     ⚑ **`scripts/broke.mjs` is its only caller and says so.** */
  "/throw-probe",
  "/help",         // and how to reach a person
] as const;

/** ⛔ PREFIX MATCH, because `/onboarding` carries steps and `/enter` carries a
 *  member — and an exact-match list would send a visitor mid-funnel to the
 *  front door, which is the same defect one level down. */
export function isPublic(path: string): boolean {
  const p = path.replace(/\/+$/, "") || "/";
  return PUBLIC.some((r) => p === r || p.startsWith(r + "/"));
}
