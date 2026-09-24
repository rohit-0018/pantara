import { viewer } from "@/lib/db/session";
import { noticesFor, unread, nameOf } from "@/lib/db/notices";
import { hydrate } from "@/lib/db/members";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrateSocieties } from "@/lib/db/societies";
import type { BellNotice } from "./BellPanel";

/* ─── ROUND 28 · L5 · THE BELL'S ONE READ, AND WHERE IT HAPPENS ─────────────

   > # ⛔ **THIS WAS AN ASYNC SERVER COMPONENT INSIDE `Shell`, AND IT PUT A CONSOLE WARNING ON EVERY ROUTE IN THE PRODUCT.**
   > *`npm run walk` rule 7: "Can't perform a React state update on a component
   > that hasn't mounted yet." It fired on `/` in one run and on `/record/ines`
   > at both widths in the next — **a warning that moved routes, because it was
   > about whichever route was compiling** — and wrapping it in `Suspense` made
   > it fire on FIFTEEN.*
   > ⛔ **DRIVEN TO THE CAUSE RATHER THAN GUESSED: with the same component
   > returning synchronously, the route walk came back at ONE finding and a
   > clean console.** *`Shell` is synchronous and every one of forty routes
   > mounts it; an async child of it is a streaming boundary in the header of
   > every page in the product.*

   ⚑ **SO THE READ MOVED TO `app/layout.tsx`, WHICH IS ALREADY ASYNC AND ALREADY
   OWNS THE CHROME.** *Round 15 lifted the rail there for the neighbouring
   reason — "a layout child React never unmounts" — and this is that ruling
   spent a second time.* **The topbar still draws the bell, through
   `BellFeed`'s context, so his "next to the prompt button" is unchanged.**

   ⛔ **AND THE THREE HYDRATES ARE HERE FOR A NAMED REASON EACH.** *`hydrate`
   resolves a member who joined at the door, so a notice can print their name;
   `hydrateStanding` tops up the event log the bar comparison reads through
   `trustOf`; `hydrateSocieties` tops up the rooms and their bars.* **A bell that
   read the fixture alone would tell a real member about a room they are already
   in and never about the one they just cleared.**                           */
export interface BellState { notices: BellNotice[]; unread: number }

export async function bellState(): Promise<BellState | null> {
  /* ─── ⛔ ROUND 30 · M2 · `viewer()` AND NOT `youAre()`, AND THIS WAS A LEAK ──
     > # ⛔ **`youAre()` FALLS BACK TO THE PROTAGONIST — `handleOf()` IS `v?.handle ?? ME` — SO `if (!you)` NEVER FIRED AND A SIGNED-OUT VISITOR WAS SERVED `ines`'s NOTIFICATIONS.**
     > *Driven at 1440 on the new 404: the rail said **Sign in** and the bell
     > beside it said **12**. Two controls on one screen disagreeing about
     > whether anybody is signed in.*
     ⛔ **AND `session.ts` ARGUES THE FALLBACK IS SAFE FOR A REASON THAT `L5`
     ITSELF BROKE:** *"the middleware turns a request with no session round
     before it reaches a private page, so the `??` fires only where nothing is
     rendered to anybody."* **True until round 28 put this read in the ROOT
     LAYOUT, which renders on `/welcome`, `/promises`, `/help` and the boundary
     pages too.** *`ROUND-26`'s whole subject, reintroduced by the round that had
     read it — and invisible until `N1` made the signed-out chrome
     distinguishable from the signed-in one.* */
  const who = await viewer();
  if (!who) return null;
  const you = who.handle;

  await hydrate();
  await hydrateStanding();
  await hydrateSocieties();

  let list: Awaited<ReturnType<typeof noticesFor>> = [];
  try { list = await noticesFor(you); } catch { list = []; }

  return {
    notices: list.map((n) => ({ ...n, name: nameOf(n.who) })),
    unread: unread(list),
  };
}
