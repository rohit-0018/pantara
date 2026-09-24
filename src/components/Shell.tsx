import * as React from "react";
import { FellBack } from "./FellBack";
import Link from "next/link";
import { MobileNav } from "./MobileNav";
import { PageIn } from "./PageIn";
import { PaletteHandle } from "./PaletteHandle";
import { BellSlot } from "./BellFeed";
import { FromLink } from "./FromLink";
import { Mark } from "./Mark";

export function Shell({
  children, title, sub, wide, flush, hue,
}: {
  children: React.ReactNode; title?: string; sub?: string; wide?: boolean; flush?: boolean;
  hue?: { solid: string; room: string; deep: string };
}) {
  return (
    /* ⛔ ROUND 15 · §M1 · THE RAIL IS NOT IN HERE ANY MORE. It is in
       `app/layout.tsx`, via `components/Rail.tsx`, where it never remounts —
       so the chrome no longer vanishes on a navigation into a dynamic segment,
       which has no `loading.tsx` of its own and used to fall back to the root
       boundary and a blank sheet.

       What stayed is the TOPBAR, and that is the priced half of the split: the
       crumb is `title`/`sub`/`hue`, nine of which are computed from the page's
       own data — `You are ${meIn.role} here`, `${unread} unread`, a lens's
       name — and a layout renders before the page and does not share its
       fetch. `components/Rail.tsx` carries the count and the reasoning. */
    <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header className="topbar" style={{
          height: "var(--topbar)", background: "var(--color-paper)",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
          padding: "0 clamp(13px, 2.4vw, 24px)", position: "sticky", top: 0, zIndex: 40,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <MobileNav />
            {/* ⛔ ROUND 19 · S2 · THE ONE PRESS BACK, and it sits BEFORE the
                crumb because that is the order the two facts are read in:
                where you came from, then where you are. It renders nothing on
                a route reached any other way. */}
            <FromLink />
            {/* Raw Materials (3b1f007e) runs a strip under its numbered rail
                reading "You are now entering ( Hello ) section". In a product
                with seventeen places, knowing which one you are standing in is
                worth more than it is on a portfolio, so it sits in the topbar
                where it is always true. */}
            {title && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                {hue && <span aria-hidden style={{ width: 9, height: 9, borderRadius: 3, background: hue.solid, flex: "0 0 auto" }} />}
                {/* ⛔ MEASURED 1.99:1 on every route in the product. */}
                <span className="hide-sm" style={{ fontSize: 13, color: "var(--color-ink-2)", whiteSpace: "nowrap" }}>You are in</span>
                <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>{title}</span>
              </span>
            )}
            {sub && <span className="hide-sm" style={{ fontSize: 13, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
          </div>
          {/* ─── ROUND 18 · S3 · THE PALETTE'S HANDLE, AND IT WAS ALREADY HERE
               WEARING SOMEBODY ELSE'S NAME ──────────────────────────────────

               ⛔ THIS PILL PRINTED `⌘K` ON ALL SIXTY-THREE ROUTES AND LINKED TO
               `/analyst`. **`Nav.tsx:61` binds ⌘K to the Switcher.** So the
               loudest control in the product — a wide pill at the top right of
               every screen — advertised a keystroke that does something else,
               and the palette's only visible handle was a 40px dashed tile at
               the bottom of the rail reading `All 20`.

               ⚑ S3 ASKS FOR A VISIBLE HANDLE AND THE HANDLE EXISTED; IT HAD
               BEEN TAKEN. The pill is already the right size, the right place
               and the right weight, and it already says ⌘K. The only thing
               wrong with it was where it went.

               ⛔ AND THE ANALYST LOSES NOTHING. It is one of twenty places on
               the map with a live figure of its own, it is a rail tile anybody
               can pin, and typing its name into this palette finds it — which
               is more doors than it had when this pill was its only one. */}
          {/* ─── ⛔ ROUND 28 · L5 · THE BELL, AND IT SITS NEXT TO THE PROMPT BUTTON ──
               > **His words: "Next to the prompt button in the top right iw ant
               > there to be a bell… just a small bell and a dro pdown menu for
               > the notificaitons so you can see what they are and then click on
               > them and it takes you to the respective lcoation."**
               ⚑ **NOTHING IS DISPLACED — his own correction when the desk asked
               whether anything should move.** *The round-18 palette handle keeps
               its size, its place and its weight, and the bell goes beside it.*
               ⛔ *It is in the `Shell` and not in sixty-three pages, which is the
               lesson `Rail.tsx` paid for in round 15: chrome each page renders
               for itself is chrome that disagrees with itself.* */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "0 0 auto" }}>
            <PaletteHandle />
            {/* ⛔ AND THE READ IS NOT HERE. *An async child of this
                synchronous shell is a streaming boundary in the header of every
                route, and it put "Can't perform a React state update on a
                component that hasn't mounted yet" on the console of whichever
                page was compiling — one route in one run, fifteen once it was
                wrapped in `Suspense`.* **`app/layout.tsx` does the read, which
                is round 15's ruling about the rail spent a second time, and
                `components/Bell.tsx` carries the whole finding.** */}
            <BellSlot />
          </div>
        </header>
        <main style={{
          flex: 1, minWidth: 0,
          padding: flush ? 0 : "6px clamp(13px, 2.4vw, 24px) 80px",
          maxWidth: wide ? undefined : 1280, width: "100%",
        }}>
          {/* ⛔ ROUND 25 · J1 · AND IF THE DATABASE COULD NOT BE REACHED, EVERY
              SURFACE SAYS SO. *It renders nothing when nothing fell back —
              `components/FellBack.tsx` carries why that is the whole point —
              and it sits ABOVE the page rather than inside it, because the
              claim is about all of what follows.* */}
          <FellBack />
          <PageIn>{children}</PageIn>
          {/* ─── ROUND 27 · K4 · THE FOOT OF EVERY SCREEN ──────────────────
              ⛔ **THE ROW: "terms and privacy are routes, REACHABLE FROM THE
              DOOR AND THE FOOTER."** *There was no footer. Twenty-one places
              and not one of them said what this platform promises or how to
              reach a person.*
              ⚑ **IT IS THREE LINKS AND A SENTENCE, and it is in the `Shell`
              rather than in twenty-one pages** — the lesson `Rail.tsx` paid for
              in round 15: chrome that each page renders for itself is chrome
              that disagrees with itself. */}
          <footer className="foot">
            {/* ⛔ ROUND 28 · `npm run walk` RULE 20 CAUGHT THE FIRST DRAFT OF THIS
                LINE: *"Pantara is a record. Nothing moves until both sides say
                so"* is a schema recital — it states the model at the reader,
                twice, at the foot of every screen. **The footer's job is the
                three links; a slogan beside them is the product explaining
                itself to somebody already inside it.** */}
            <span>Pantara</span>
            <nav>
              <Link href="/promises">What we promise</Link>
              <Link href="/promises?d=held">What we hold</Link>
              <Link href="/help">Reach a person</Link>
            </nav>
          </footer>
        </main>
    </div>
  );
}

/* ⛔ ROUND 28 · L5 · `Mark` MOVED TO `components/Mark.tsx`, AND IT IS NOT A
   TIDY-UP. *Two `"use client"` files imported one symbol from this module —
   `AnalystChat.tsx` and `MobileNav.tsx`, both `import { Mark } from "./Shell"`
   — and **a module a client component imports ONE symbol from is a module whose
   WHOLE GRAPH goes to the browser**.* The moment this file imported `Bell`,
   which reads the record, Turbopack panicked: **"the chunking context does not
   support external modules (request: node:fs)"**, `/welcome` served 500 and so
   did every other route. ⚑ *`lib/joined.ts` and `lib/public.ts` both exist for
   this exact reason and say so in their headers; this is the third time.*
   ⛔ **AND A RE-EXPORT HERE WOULD HAVE FIXED NOTHING: a client file importing
   `Mark` THROUGH this module still pulls this module's graph.** *Both callers
   point at `./Mark` directly.* */
export function Wordmark({ size = 17.5 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <Mark size={24} />
      <span className="display" style={{ fontSize: size, letterSpacing: "-0.045em" }}>Pantara</span>
    </span>
  );
}
