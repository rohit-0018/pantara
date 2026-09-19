"use client";
import * as React from "react";
import Link from "next/link";
import { AnimateView } from "motion-plus/animate-view";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "./icons";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import { SURFACE_HUE } from "@/lib/palette";

/* ─── ROUND 10 · §AI1 + §AO1 · THE PROFILE, SPLIT IN TWO AND SAYING SO ───────

   HIS ASK: *"Within your profile, which in my opinion should be split into two
   halves, thinking creatively using animations and styles and display choices
   how that can look."*

   AND HIS COMPLAINT, WHICH IS THE SAME THING FROM THE OTHER SIDE: *"Too much
   information on one page with a lot of small text, and unclear navigation…
   the navigation to the Pantara Life profile is not clear and much of the
   other info is all over the place."*

   ⛔ DRIVEN BEFORE BUILDING, AND THE MEASUREMENT IS THE DESIGN BRIEF.
   `/record/kasper` is 6,713px — six and a half screens — and **the words
   "Pantara Life" do not appear on it anywhere.** The two halves already exist
   as two routes, `/record/[handle]` and `/life/[handle]`. What did not exist
   was any object saying so. A split nobody can see is not a split.

   ⛔ SO THE SPLIT IS AN OBJECT, NOT A LINK. Two named cards at the top of BOTH
   pages: the half you are in, open and in its own hue, and the half you are
   not, closed to an edge. Neither is a button labelled "Open it" in 13px
   type — they are the two halves, both always on screen, and pressing the
   closed one turns the page into it.

   MOTION SOURCE · `AnimateView`'s `name`, motion://docs/react/react-animate-view
   and motion://examples/react/animate-view-app-store, through the pattern
   `components/SharedJob.tsx` already established here: when a named view leaves
   and another with the same name enters in one transition, the two perform a
   shared-element animation. So the closed edge does not fade out and a header
   fade in — **the edge you pressed grows into the head of the page it opens.**
   The name is `half-<handle>-work|life`, which is unique by construction: one
   member, two halves, one of each on screen.

   ⛔ AND IT ADDS NO RESTING STYLE. With JavaScript off the two cards are two
   links in a grid, both complete and both legible. Standing rule ①.          */

export type Half = "work" | "life";

/* ⛔ THE TWO HUES ARE THE PRODUCT'S OWN AND NOT MINE. `SURFACE_HUE.record` is
   the record's colour everywhere else in the tree and `SURFACE_HUE.life` is
   Pantara Life's — so the two halves are already two colours a member has been
   reading for twenty tabs, and the split needs no new one. */

export function Halves({
  handle, here, workFigure, workLabel, lifeFigure, lifeLabel, name,
}: {
  handle: string;
  /** which half this page IS */
  here: Half;
  workFigure: string; workLabel: string;
  lifeFigure: string; lifeLabel: string;
  /** the member, so the closed half can say whose it is without a second read */
  name: string;
}) {
  return (
    <div className="halves">
      <HalfCard
        handle={handle} half="work" open={here === "work"} name={name}
        title="Work profile" gloss="Confirmed work only"
        figure={workFigure} label={workLabel} icon="record" hue={SURFACE_HUE.record}
      />
      <HalfCard
        handle={handle} half="life" open={here === "life"} name={name}
        title="Pantara Life" gloss="The rest of you. None of it touches standing"
        figure={lifeFigure} label={lifeLabel} icon="life" hue={SURFACE_HUE.life}
      />
    </div>
  );
}

function HalfCard({
  handle, half, open, title, gloss, figure, label, icon, hue, name,
}: {
  handle: string; half: Half; open: boolean; title: string; gloss: string;
  figure: string; label: string; icon: "record" | "life";
  hue: { solid: string; room: string; deep: string }; name: string;
}) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const href = half === "work" ? `/record/${handle}` : `/life/${handle}`;

  const inner = (
    <motion.div
      className="half"
      data-open={open ? "" : undefined}
      /* ⛔ THE CLOSED HALF LIFTS TOWARD THE POINTER AND THE OPEN ONE DOES NOT,
         because the open one is not a destination — it is where you are, and a
         surface that reacts to a pointer it will not answer is a lie with a
         spring in it. */
      whileHover={open || reduced ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: theme.transitions.snap.stiffness, damping: theme.transitions.snap.damping }}
      style={{
        ["--half-solid" as string]: hue.solid,
        ["--half-room" as string]: hue.room,
        ["--half-deep" as string]: hue.deep,
      }}
    >
      <span className="half-top">
        <span className="half-mark" aria-hidden><Icon name={icon} size={15} /></span>
        <b>{title}</b>
        {/* ⛔ "you are here" was three words restating the breadcrumb eight
            pixels above it, which reads "You are in Kasper Mikkelsen". The open
            half is already the one with no ground and a rule down its edge —
            the difference is drawn, so it does not also need saying. */}
      </span>
      {/* the gloss is the half's whole argument and only the OPEN half has room
          for it — the closed one is an edge and an edge that explains itself is
          not an edge */}
      {open && <span className="half-gloss">{gloss}</span>}
      <span className="half-fig">
        <span className="fig" data-figure={figure}>{figure}</span>
        <i>{label}</i>
      </span>
    </motion.div>
  );

  /* the half you are in is not a link to itself */
  const body = open ? inner : (
    <Link href={href} className="half-link" aria-label={`${title} — ${name}`}>{inner}</Link>
  );

  return (
    <AnimateView
      name={`half-${handle}-${half}`}
      share={{ transition: { duration: theme.transitions.page.duration, ease: theme.transitions.page.ease } }}
    >
      {body}
    </AnimateView>
  );
}
