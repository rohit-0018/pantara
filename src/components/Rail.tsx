import * as React from "react";
import Link from "next/link";
import { Nav } from "./Nav";
import { Avatar } from "./Picture";
import { MarkLoop } from "./Mark";
import { CreditMeter } from "./Credits";
import { creditsOf } from "@/lib/credits";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { railCounts } from "@/lib/atlas";
import { findIndex } from "@/lib/find";
import { logOut } from "@/server/logOut";
import { isHouse } from "@/lib/house";

/* ─── ROUND 15 · §M1 · THE RAIL, LIFTED OUT OF THE PAGE ──────────────────────

   ⛔ THE FAULT, AND IT IS ON EVERY NAVIGATION. `Shell` was rendered by every
   `page.tsx` and by no layout — so a route-level `loading.tsx` replaced the
   page AND the chrome with it. On the twenty slug routes `§AN` had papered over
   it by making the loader render `Shell` too; on the NINE DYNAMIC segments
   there is no `loading.tsx` at all, the root boundary catches them, and the
   rail, the counts, the credit meter and the way out all disappeared for as
   long as the route took. **Nobody reports that as a bug. They say the app
   flickers, and he has been looking at it since the first round.**

   ⛔ THE SPLIT, AND IT IS THE ONE PRICED IN `FOUND-NOT-FIXED ⑧` RATHER THAN THE
   MOVE THAT WAS TEMPTING. Driven with `grep` before touching anything: 32 pages
   render `Shell`, 26 of their titles are literals `SURFACES` already holds by
   slug — but **nine titles and twelve `sub`s are computed from the page's own
   data**, and a layout renders BEFORE the page and does not share its fetch.
   `/society/[id]`'s sub is `You are ${meIn.role} here`; `/inbox`'s is
   `${unread} unread`; `/market/[lens]`'s is the lens's name. A layout cannot
   know any of it without reading the seed a second time per navigation and
   keeping two copies of a dozen page computations in step forever.

   **So the rail goes up and the breadcrumb stays down.** The rail is derived
   from nothing but the signed-in account, it is the same on all 63 routes, and
   it is the part with state in it — a scroll position, a meter, counts. The
   topbar stays with the page because the crumb is the page.

   ⚑ WHAT THIS DOES NOT FIX, STATED SO NOBODY THINKS IT DID: the topbar is still
   re-rendered per navigation. It is 56px of near-identical markup and the
   loading boundary renders it too, so nothing visibly changes — but it is a
   repaint, not a persistence, and if `MobileNav` ever holds open state it will
   have to follow the rail up.                                                 */

/* §AA4 · the rail said 11, the page said 24 and the hero said 17, because three
   files each had their own idea of what "my work" is. One definition:
   everything you hold that has not finished.

   ⛔ ROUND 18 · S5 · AND IT LIVES IN `lib/atlas.ts` NOW, NOT HERE. The map on
   the front page gives every place a live figure, and a map with its own idea
   of "my work" would be the same fault with a nicer view — a fourth copy.
   `railCounts()` and the map read one definition, so the badge beside a name
   and the figure under it cannot disagree. */
function counts(me: string | null): Record<string, number> {
  /* ⛔ ROUND 25 · J6 · A VISITOR HAS NO COUNTS, AND NO COUNTS IS NOT ZERO.
     *A badge reading 0 says "you have nothing"; no badge says "this is not
     about you", which is what a stranger at the door is owed.* */
  return me ? railCounts(me) : {};
}

export async function Rail() {
  /* ─── ROUND 25 · J6 · THE RAIL IS THE VIEWER ───────────────────────────────
     > # ⛔ **IT SHOWED THE PROTAGONIST'S AVATAR, LABELLED "You", LINKED TO HER RECORD, ON EVERY SCREEN, FOR EVERYBODY.**
     > *And the two badges beside it counted HER work and HER inbox.* **`J6`: it
     > is on every screen; it is the single highest-value fix in the product.**
     ⚑ **A VISITOR AT THE DOOR GETS NO "You" AND NO COUNTS**, which is the
     honest answer rather than a zero: `/enter` and `/welcome` are public and a
     stranger has no work to count. */
  /* ⛔ THE RESOLVER FIRST: a member who joined at the door is in
     `MEMBER_BY_HANDLE` only after this, and the rail is the first thing that
     needs their name. `lib/db/members.ts` carries why. */
  await hydrate();
  const who = await viewer();
  const handle = who?.handle ?? null;
  const me = handle ? MEMBER_BY_HANDLE[handle] : undefined;
  return (
    /* ⛔ ROUND NINE, SHARED CHROME · THE CREDITS CONTROL THAT HIDES.
       The rail is `height: 100dvh` with `overflow: visible`, so once its
       contents exceed the viewport the bottom cluster — the credits meter, your
       own avatar and the way out — falls below the fold with no way to reach
       it. MEASURED at 1440: the rail's content is 750px tall, so at a 640px
       viewport the meter sits at y=750 and is unreachable. A laptop with
       browser chrome is routinely under 700px, so this was not an edge case.

       It scrolls itself. `overscroll-behavior: contain` is required by `walk`
       rule 3 so a trackpad flick inside the rail does not chain to the page
       behind it, and nothing inside is `position: sticky`, so making it a
       scroll container traps no sticky — `walk` rule 1 checked. */
    <aside className="rail noscroll" style={{
      background: "var(--color-surface)", position: "sticky", top: 0, height: "100dvh",
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      overflowY: "auto", overscrollBehavior: "contain",
    }}>
      <div>
        {/* ⛔ ROUND 32 · P1 · THE WORST OF THE SEVENTY-EIGHT, AND IT WAS ON
            EVERY PUBLIC PAGE. *`app/layout.tsx` mounts this rail on all forty
            routes, so `href="/"` was in the visitor chrome of `/welcome`,
            `/enter`, `/forgot`, `/promises`, `/help` and `/onboarding` — and
            `/` is not public.* ⛔ **`middleware.ts` is `pathname === "/" ? ""`,
            so `/` redirects with NO `?to=`: the bounced strip does not render
            and the press is COMPLETELY SILENT — you land on the page you were
            already on with nothing saying why.**
            ⚑ **It is not `wayTo` either: a home mark should go HOME, and a
            visitor's home is `/welcome`.** *Sending them to a sign-in to read
            the front door would be a worse answer than the bug.*
            ⛑ *`welcome/page.tsx` records round 29 `N1` finding this exact
            `href="/"` on a different control and fixing it only there.* */}
        <Link href={handle ? "/" : "/welcome"} style={{ display: "grid", placeItems: "center", height: "var(--topbar)" }} aria-label="Pantara home">
          <MarkLoop />
        </Link>
        {/* ⛔ ROUND 29 · N1 · AND THE NAV IS A MEMBER'S. *Round 25 wrote the rule
            twelve lines above — "a visitor at the door gets no You and no
            counts" — and gated the FIGURES on `handle` while leaving the DOORS
            ungated.* **Driven: `/welcome` served a signed-out visitor links to
            `/work`, `/wire`, `/inbox` and `/make`, every one of which answers
            307 back to the page they are standing on.** ⚑ *refero `86abca2b`,
            image opened: the anonymous header carries exactly the acts a
            stranger can perform and nothing else.* */}
        {handle && <Nav counts={counts(handle)} me={handle} index={findIndex()} />}
      </div>
      <div style={{ display: "grid", justifyItems: "center", gap: 2, padding: "12px 6px 14px" }}>
        {/* §X1 · what you have left, bottom left, on every screen
            ⛔ ROUND 26 · K4 · and it is the READER's balance. *It read the
            protagonist's, on every screen, for every member.* ⚑ A visitor with
            no session gets no meter, by the same rule as the badges above: no
            figure says "this is not about you", and a zero does not. */}
        {handle && <CreditMeter c={creditsOf(handle)} />}
        {handle && me && (
          <Link href={`/record/${handle}`} style={{ display: "grid", justifyItems: "center", gap: 5, padding: "6px 4px" }} title={me.name}>
            <Avatar handle={handle} size={30} />
            <span style={{ fontSize: 10, fontWeight: 600, color: "var(--color-ink-2)" }}>You</span>
          </Link>
        )}
        {/* ─── ⛔ ROUND 29 · N1 · THE WAY OUT, OR THE WAY IN ──────────────────
            > # ⛔ **A SIGNED-OUT VISITOR WAS SHOWN A "LOG OUT" BUTTON.** *Driven:
            > `/welcome`'s own HTML carried it twice, and `href="/enter"` zero
            > times.*
            ⚑ **THE SYMMETRY IS THE POINT, AND IT IS refero `86abca2b`'s LESSON:**
            *the anonymous header offers the one act a stranger can perform.*
            **A member's way out and a visitor's way in occupy the same corner,
            so the place that ends a session is the place that starts one.**
            ⛔ *Round 25's comment below stays OUTSIDE this branch: a JSX comment
            inside a ternary arm is a parse error, which is how the first draft of
            this edit broke the file — and writing that sentence with the comment
            delimiters IN it closed this one early, which is how the second did.* */}
        {/* ─── ROUND 25 · J5 · SIGNING OUT SIGNS YOU OUT ──────────────────────
            > # ⛔ **IT WAS A PLAIN LINK TO THE FRONT PAGE.**
            > *`lib/db/session.ts` `close(token)` has existed since round 22 and
            > had ZERO CALLERS in the whole tree — and its own comment argues the
            > case at length: "a cookie-only sign-out leaves a live credential on
            > whatever copied it, which is the whole reason this is a table and
            > not a JWT."* **The argument was written and never spent.**
            ⛔ **A FORM AND NOT A HANDLER.** *It works with scripting off, which
            the way OUT of a product had better do* — and `walk`'s no-JavaScript
            pass is why nothing here is a click. */}
        {/* ─── ⛔ ROUND 32 · P6 · THE WAY INTO THE INVITATION ROSTER ──────────
            > # ⛔ **`/invites` HAD NO INBOUND LINK IN THE WHOLE TREE.**
            > *Driven: three hits outside its own folder and not one is a link —
            > two `did()` hrefs and an import. Zero rail tiles, zero switcher
            > rows; it is not in `SURFACES`, so it is not in `findIndex()` and
            > not in the mobile sheet.* **A page reachable only by knowing it is
            > there — and it is the page his own ruling rests on: a thousand
            > beta members on a forwardable invite link.**
            ⛔ **AND IT IS NOT A TWENTY-SECOND PLACE.** *`G15`: House is one
            extra FIELD on an account, never a route. Adding `invites` to
            `SURFACES` gives it a rail tile for everybody, a switcher row, a
            live figure on the front page's map and a line in
            `TOTAL_OBJECTIVES`.* **So it hangs off the field — `isHouse(handle)`
            — in the rail's foot, beside the other two controls that are about
            the account rather than about the product.** */}
        {handle && isHouse(handle) && (
          <Link href="/invites" className="rail-item" title="Invitations"
            style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 4px 6px", borderRadius: "var(--r-sm)", color: "var(--color-ink-2)", width: "100%" }}>
            <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
              <path d="M2.6 5.6h14.8v8.8H2.6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M2.6 6.2L10 11l7.4-4.8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 10, fontWeight: 600 }}>Invites</span>
          </Link>
        )}
        {handle ? (
          <form action={logOut} style={{ width: "100%" }}>
          <button type="submit" title="Log out" className="rail-item"
            style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 4px 6px", borderRadius: "var(--r-sm)", color: "var(--color-ink-2)", width: "100%", background: "transparent", border: 0, cursor: "pointer", font: "inherit" }}>
            <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
              <path d="M12.4 14.4v1.4a1.8 1.8 0 01-1.8 1.8H4.8A1.8 1.8 0 013 15.8V4.2a1.8 1.8 0 011.8-1.8h5.8a1.8 1.8 0 011.8 1.8v1.4"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8.6 10h8.4M17 10l-2.6-2.6M17 10l-2.6 2.6"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 10, fontWeight: 600 }}>Log out</span>
          </button>
          </form>
        ) : (
          <Link href="/enter" className="rail-item" title="Sign in"
            style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 4px 6px", borderRadius: "var(--r-sm)", color: "var(--color-ink-2)", width: "100%" }}>
            {/* the same door glyph, turned around: a member leaves through it,
                a visitor comes in through it. */}
            <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
              <path d="M7.6 14.4v1.4a1.8 1.8 0 001.8 1.8h5.8a1.8 1.8 0 001.8-1.8V4.2a1.8 1.8 0 00-1.8-1.8H9.4a1.8 1.8 0 00-1.8 1.8v1.4"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M11.4 10H3M3 10l2.6-2.6M3 10l2.6 2.6"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 10, fontWeight: 600 }}>Sign in</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
