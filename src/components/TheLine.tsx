"use client";
import * as React from "react";
import Link from "next/link";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · THE LINE — Trust & Safety's signature ─────────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The headline is **"Two things a machine may
   never conclude"** and the line under it names them: removing a member, and
   releasing held money. **That is the most important sentence in the product's
   safety model and it was a sentence.** Nothing drew the boundary it describes,
   so a reader had no way to see what the machine DOES do, or how much is
   standing on the far side of the line waiting for a person.

   Everything automatic runs left to right and stops. A hard rule. And past it,
   the two conclusions only a person reaches, each carrying what is actually
   queued behind it right now.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: a person deciding.
   The figures past the line are live — reports waiting, money frozen — and they
   fall when somebody concludes one. Nothing ever crosses the line on its own,
   which is the whole claim, and an object that animated something across it
   would be contradicting the headline it sits under.

   MOTION SOURCE · the figures are Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number. ⛔ Nothing
   travels along the rail: a safety page that animates a queue moving is a
   safety page implying things are being handled. Thirteen reports are waiting
   on a person, and the drawing says so by standing still.                      */

export function TheLine({ automatic, human }: {
  automatic: { label: string; n: number | null }[];
  human: { label: string; figure: string; label2: string; href: string }[];
}) {
  return (
    <div className="tl">
      <div className="tl-side">
        <span className="tl-eyebrow">What the machine concludes</span>
        <div className="tl-auto">
          {automatic.map((a) => (
            <span key={a.label} className="tl-chip">
              {a.n !== null && <SpringNum value={a.n} size={12} weight={750} />}
              <i>{a.label}</i>
            </span>
          ))}
        </div>
      </div>

      {/* ⛔ THE RULE. It is heavier than anything else on the object because it
          is the only part of it that is a claim rather than a count. */}
      {/* ⛔ THE LABEL IS A SIBLING OF THE RULE, AND THIS IS THE FOURTH TIME
          THIS ROUND. The Wire's clock, the Run-out's NOW, the Ceiling's cap,
          and now this one: a label positioned OUTSIDE a coloured rule still
          inherits that rule's ground, and the contrast lens reads it at 1:1
          every time. **A figure positioned outside its parent is still
          measured inside it.** Four occurrences make it a rule rather than a
          slip, and it is written into `STILL.md` as one. */}
      <span className="tl-rule" aria-hidden />
      <i className="tl-rule-lab">a person, from here</i>

      <div className="tl-side">
        <span className="tl-eyebrow tl-eyebrow-hot">What only a person concludes</span>
        <div className="tl-human">
          {human.map((h) => (
            <Link key={h.label} href={h.href} className="tl-card">
              <span className="tl-card-label">{h.label}</span>
              <span className="tl-card-fig">{h.figure}</span>
              <span className="tl-card-sub">{h.label2}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
