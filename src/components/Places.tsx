"use client";
import * as React from "react";
import Link from "next/link";
import { Cursor, useCursorState } from "motion-plus/react";
import { motion } from "motion/react";
import { wayTo } from "@/lib/way";

/* ─── ROUND 13 · §② D1 + D4 · THE PLACES, AND WHAT EACH ONE IS FOR ───────────

   ⛔ HIS WORDS, AND THEY ARE THE WHOLE REASON THIS EXISTS: *"it tries justifying
   itself with jobs, instead of talking socialfi and saying which tabs are here
   and what they do in a broader sense."* The door carried an eight-row table of
   OPEN JOBS with the acceptance test on every row — a work surface pasted onto
   a front door — and it never once named the twenty places behind the door. The
   table is gone. This is what replaced it.

   ⛔ AND IT IS TEXT. `BRIEF-13.md` F3: bordered small objects per 100 text nodes
   must FALL. Twenty places drawn as twenty cards would have been the last
   round's mistake with a new subject. There is not one border, one card or one
   background on this section — twenty names, twenty lines, in three columns.
   The only paint is the field colour on the rule beside each name.

   MOTION SOURCE · Motion+ `Cursor` with custom content,
   motion://examples/react/cursor-custom-content (MotionScore A), resolved
   through the MCP:

       const { zone } = useCursorState()
       <Cursor style={cursor}>{zone === "message" ? <p>View gallery</p> : null}</Cursor>
       <motion.img data-cursor-zone="message" … />

   `Cursor` had ZERO uses in this product — `BRIEF-13.md` F5 names it as one of
   the six families where the distinctness is. Here the zone is the place's own
   JOB ("Find work", "Get paid", "Belong somewhere"), so the pointer answers the
   question a stranger is actually asking while they read a list of twenty
   names: which of these is for me?

   AMPLITUDE, declared and measured (F2) · the reticule is 12px at rest and
   morphs to a ~150×34 label — a 12× area change — and it tracks the pointer
   across the full width of the section on a spring. It is the largest hover
   response in the product.

   ⛔ THE AT-REST RULE DECIDES THE LAYOUT, NOT THE CURSOR. Every place's line is
   in the served HTML, readable with no pointer, no hover and no JavaScript —
   which is also the only reason this works on a phone, where there is no cursor
   at all. The `Cursor` is an ADDITION to a complete list, never the way you
   read it.

   REFERO · Faire Market (screen b799a06e, image opened) — its "Join us for
   Faire Market" block is three columns of heading + one plain line on a tinted
   ground, no cards, no icons, no borders. That is the composition. */

export type Place = { slug: string; name: string; plain: string; job: string; hue: string };

export function Places({ places, signedIn }: { places: Place[]; signedIn: boolean }) {
  const { zone } = useCursorState();

  return (
    <>
      {/* ⛔ `follow` keeps the browser's own cursor: this is a reticule ALONGSIDE
          the pointer, not a replacement for it. A marketing page that takes the
          system cursor away makes selecting a line feel broken, and the door is
          still a page people read. */}
      <Cursor
        follow
        magnetic={{ morph: false, snap: 0 }}
        spring={{ stiffness: 420, damping: 32 }}
        className="places-cursor"
        style={{ width: 12, height: 12 }}
      >
        {zone ? (
          <motion.span
            className="places-cursor-label"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 520, damping: 30 }}
          >
            {zone}
          </motion.span>
        ) : null}
      </Cursor>

      <ul className="places">
        {places.map((p) => (
          <li key={p.slug}>
            <Link href={wayTo(`/${p.slug}`, signedIn)} data-cursor-zone={p.job} style={{ ["--ph" as string]: p.hue }}>
              <span className="places-name">{p.name}</span>
              <span className="places-line">{p.plain}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
