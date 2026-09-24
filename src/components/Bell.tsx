import { youAre } from "@/lib/db/session";
import { noticesFor, unread, nameOf } from "@/lib/db/notices";
import { hydrate } from "@/lib/db/members";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrateSocieties } from "@/lib/db/societies";
import { BellPanel } from "./BellPanel";
import { readNotices } from "@/server/acts/readNotices";

/* ─── ROUND 28 · L5 · THE BELL, AND ITS ONE READ ────────────────────────────

   ⛔ **`Shell` IS SYNCHRONOUS AND EVERY SURFACE MOUNTS IT**, so the read cannot
   live there. *This is an async server component nested inside it — the one
   shape that lets a synchronous shell carry a fetched control without making
   sixty-three pages `await` something.*

   ⚑ **AND THE THREE HYDRATES ARE HERE FOR A NAMED REASON EACH.** *`hydrate`
   resolves a member who joined at the door, so a notice can print their name;
   `hydrateStanding` tops up the event log the bar comparison reads through
   `trustOf`; `hydrateSocieties` tops up the rooms and their bars.* **A bell that
   read the fixture alone would tell a real member about a room they are already
   in and never about the one they just cleared.**

   ⛔ **AT REST IT RENDERS THE CONTROL AND THE COUNT IN THE SERVED MARKUP.** *No
   figure waits for a client fetch, and with no JavaScript the bell is a button
   that says how many — which is the honest half of what it does.*          */
export async function Bell() {
  const you = await youAre();
  /* ⛔ NOT SIGNED IN IS NOT AN EMPTY BELL. *`/welcome` is the signed-out door
     and nothing has happened to nobody.* */
  if (!you) return null;

  await hydrate();
  await hydrateStanding();
  await hydrateSocieties();

  let list: Awaited<ReturnType<typeof noticesFor>> = [];
  try { list = await noticesFor(you); } catch { list = []; }

  return (
    <BellPanel
      notices={list.map((n) => ({ ...n, name: nameOf(n.who) }))}
      unread={unread(list)}
      /* ⛔ THE ACT IS HANDED DOWN, NOT IMPORTED BY THE CLIENT. *A `"use client"`
         file importing an act pulls PGlite into the browser chunk and Turbopack
         panics: "the chunking context does not support external modules
         (request: node:fs)".* **`BellPanel`'s header carries the whole finding.** */
      mark={readNotices}
    />
  );
}
