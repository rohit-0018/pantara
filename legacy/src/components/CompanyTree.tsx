"use client";
import * as React from "react";
import Link from "next/link";
import { AnimateActivity } from "motion-plus/animate-activity";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Avatar } from "./Picture";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import type { TreeNode } from "@/lib/company";

/* ─── ROUND 10 · §AJ4 · THE COMPANY TREE ─────────────────────────────────────

   HIS ASK: *"The person who has the company account should also have
   functionality to add other people, and you can see the company tree and
   multiple people who are involved, with profiles in Pantara. This is a graph
   and it moves — Motion+."*

   COMPOSITION · refero, The Org (theorg.com/org/google, screen 9152c827),
   opened and read. Taken: one root, a connector bar, rows beneath it, and a
   per-node count of how many sit below — which is the only figure that makes a
   tree navigable rather than merely drawn.
   ⛔ Refused: its forty identical bordered white cards, and the JOB TITLE as
   the node's second line. `lib/company.ts` carries why at length; the short
   version is that a title is a claim nobody checked, and this is the one
   product where a person's second line has to be something another party
   ticked. So the second line is confirmed deliveries and the role is the
   member's own word at declared weight.

   MOTION SOURCE, and it is two mechanisms doing two different jobs:

   · `AnimateActivity`, motion://docs/react/animate-activity, with
     `layoutMode="pop"` — a branch is a SUBTREE being shown or hidden, which is
     the exact thing this component is for, and `pop` takes the hidden branch
     out of layout as it leaves so the rows below close the gap instead of
     jumping into it. `components/Steps.tsx` established the pattern here.
   · `pathLength`, motion://examples/react/path-drawing — the connector from a
     parent to its branch DRAWS ITSELF as the branch opens. A tree whose lines
     are already there when the nodes arrive is a picture of a tree; a tree
     whose lines travel is the graph he asked for.

   ⛔ AMPLITUDE, MEASURED RATHER THAN CHOSEN, which is `suspend.mjs`'s pattern
   applied to a gesture instead of a route. The branch's height is what the
   opening animation actually has to travel, and it is not a number I picked:
   it is `under.length × 58px + gaps`, so a two-person branch opens in half the
   time a six-person branch does and both arrive at the same VELOCITY. The
   connector's draw is tied to the same figure. A fixed duration would make the
   small branch feel sluggish and the big one feel flung.

   ⛔ COMPLETE AT REST, AND THE FIRST DRAFT OF THIS FILE BROKE IT. Every branch
   is OPEN in the served HTML — a tree that arrives collapsed has told you
   nothing — but the connectors were written with `initial={{ pathLength: 0 }}`
   and a `useInView` gate, which means the served frame is a tree with **no
   lines in it**, held that way until the element scrolls into view. That is
   standing rule ①'s exact words, and `npm run walk`'s `atrest` gate exists
   because I have broken it before. `initial={false}`: the lines are drawn on
   the first frame, and the drawing animates when a branch is RE-OPENED, which
   is the only moment a line genuinely arrives.                               */

const ROW = 58;          /* one node's height, and the unit the amplitude is in */

export function CompanyTree({ root }: { root: TreeNode }) {
  return (
    <LayoutGroup>
      <div className="ctree"><Node node={root} isRoot /></div>
    </LayoutGroup>
  );
}

function Node({ node, isRoot }: { node: TreeNode; isRoot?: boolean }) {
  const [open, setOpen] = React.useState(true);
  const reduced = useReducedMotion();
  /* ⛔ THE NODE'S COLOUR IS THE MEMBER'S OWN IDENTITY HUE, which every avatar
     in this product already carries — so the tree is coloured by WHO is in it
     rather than by a palette invented for a chart. */
  const ink = `hsl(${MEMBER_BY_HANDLE[node.seat.handle]?.hue ?? 0} 58% 42%)`;

  /* the amplitude: how far this branch has to travel when it opens */
  const travel = node.under.length * ROW;
  const seconds = Math.min(0.62, 0.22 + travel / 900);
  /* ⛔ WHERE THE SPINE STOPS, AND THE FIRST VERSION RAN IT OFF THE END.
     The spine was `height: 100%` of the branch, and a branch is as tall as its
     children INCLUDING their own sub-branches — so on Meridian, three levels
     deep, it trailed a hundred and twenty pixels past the last person in it,
     pointing at nobody. It has to stop at the LAST DIRECT CHILD's row, and the
     distance from there to the bottom is that child's own descendants: every
     row is `ROW` tall, so the tail is `below × ROW`. */
  const last = node.under[node.under.length - 1];
  const tail = last ? last.below * ROW : 0;

  return (
    <div className="ctree-node" style={{ ["--ct-ink" as string]: ink }}>
      <div className="ctree-row" data-root={isRoot ? "" : undefined}>
        <Link href={`/record/${node.seat.handle}`} className="ctree-who">
          <Avatar handle={node.seat.handle} size={30} />
          <span className="ctree-text">
            <b>{node.name}</b>
            {/* ⛔ THE SECOND LINE IS THE CONFIRMED COUNT, NOT THE TITLE.
                The role is present and it is the member's own word, so it sits
                where every declared thing in this product sits: lighter, after
                the fact that somebody else put there. */}
            {/* ⛔ THE WORD "confirmed" WAS ON EVERY ROW, which is this round's
                own rule in words rather than in grounds: a caption repeated on
                every member of a set captions nothing. The column is named
                once, in the section's sub, and each row carries the figure in
                that member's own hue and their own word for what they do. */}
            <span className="ctree-line">
              <span className="fig" data-figure={String(node.confirmed)}>{node.confirmed}</span>
              <i>{node.seat.role}</i>
            </span>
          </span>
        </Link>

        {node.under.length > 0 && (
          <button type="button" className="ctree-toggle" aria-expanded={open}
            onClick={() => setOpen((v) => !v)}>
            <span className="fig">{node.below}</span>
            <span className="ctree-chev" data-open={open ? "" : undefined} aria-hidden>
              <svg width="9" height="9" viewBox="0 0 10 10"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <span className="sr-only">{open ? "Hide" : "Show"} the {node.below} under {node.name}</span>
          </button>
        )}
      </div>

      {node.under.length > 0 && (
        <div className="ctree-branch">
          {/* the connector, drawn. One vertical spine and a tick into each row,
              so the geometry is honest about who was added by whom. */}
          {/* ⛔ THE SPINE IS DRAWN AND THE TICKS ARE NOT, AND DRIVING IT IS
              WHY. The first version put a horizontal tick into each child row
              as its own `pathLength` path inside this SVG — and with
              `preserveAspectRatio="none"` on a box whose real height is not
              `n × ROW` (a child with its own branch is taller), every tick
              landed in the wrong place. They were also the same distinction
              twice: each child row already carries a 3px rule in that member's
              own hue, which is exactly "this node starts here". One line, and
              it is the one that says who added whom. */}
          <svg className="ctree-wire" width="20" aria-hidden
            style={{ bottom: tail }}
            viewBox="0 0 20 100" preserveAspectRatio="none">
            <motion.path
              d="M10 0 V 100"
              fill="none" stroke="var(--ct-ink, var(--color-ink-3))" strokeWidth="1.5" strokeOpacity=".45"
              initial={false}
              animate={{ pathLength: open ? 1 : 0 }}
              transition={{ duration: reduced ? 0 : seconds, ease: [0.22, 1, 0.36, 1] }}
              style={{ vectorEffect: "non-scaling-stroke" }}
            />
          </svg>

          <div className="ctree-kids">
            {node.under.map((u) => (
              <AnimateActivity key={u.seat.handle} layoutMode="pop" mode={open ? "visible" : "hidden"}>
                <div><Node node={u} /></div>
              </AnimateActivity>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
