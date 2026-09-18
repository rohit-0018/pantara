"use client";
import * as React from "react";
import { SpringNum } from "./draw";

/* ─── ROUND 9V · V-F3 · THE CEILING — Premium's signature moment ──────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The door says **"3 caps you are against"**
   and the section under it argues the upgrade in prose: *"Projects running: 2
   running, 1 allowed. Operator allows 6. Ventures: 13 running, 2 allowed."*
   A pricing page making its case in sentences, on the one surface where the
   case is entirely arithmetic.

   One bar per cap. What you are running, your plan's ceiling as a hard rule,
   and the next plan's ceiling marked on the same axis — so the upgrade is a
   DISTANCE rather than a claim.

   ⛔ OVER THE CAP IS DRAWN AS OVER, AND THAT IS THE DECISION IN THE OBJECT.
   This member is running **13 ventures against an allowance of 2** — 650% of
   the ceiling. A bar clamped at 100% would draw that identically to somebody at
   exactly their limit, which flatters the plan and lies about the breach. The
   axis runs to whichever is largest: what you are running, your cap, or the
   next tier's cap.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: crossing a cap.
   Close a venture and the bar falls back under its rule. Nothing to show and
   the section does not render — the page already only draws it when
   `atLimit.length > 0`.

   MOTION SOURCE · the figures are Motion+'s `AnimateNumber` through this
   product's `SpringNum`, motion://docs/react/react-animate-number, so what you
   are running travels when it changes. ⛔ The BARS do not grow in: a pricing
   page whose ceiling assembles itself is a pricing page that is briefly wrong
   about what you are allowed, and every bar is at its true width in the served
   HTML.                                                                        */

export function Ceiling({ rows, nextName }: {
  rows: { key: string; label: string; used: number; cap: number; next: number | null }[];
  nextName: string | null;
}) {
  if (!rows.length) return null;

  return (
    <div className="ce">
      {rows.map((r) => {
        /* the axis runs to the largest of the three, never clamped to the cap */
        const span = Math.max(r.used, r.cap, r.next ?? 0) * 1.06 || 1;
        const pc = (v: number) => Math.min(100, Number(((v / span) * 100).toFixed(2)));
        const over = r.used > r.cap;
        return (
          <div key={r.key} className="ce-row" data-over={over ? "true" : undefined}>
            <span className="ce-lab">{r.label}</span>

            <span className="ce-track">
              <span className="ce-fill" style={{ width: `${pc(r.used)}%` }} />
              {/* ⛔ THE LABEL IS A SIBLING OF THE RULE. Third time this round:
                  inside the rule it inherits the rule's own ground and the
                  contrast lens reads it at 1:1. A figure positioned outside its
                  parent is still measured inside it. */}
              <span className="ce-cap" style={{ left: `${pc(r.cap)}%` }} aria-hidden />
              <i className="ce-cap-lab" style={{ left: `${pc(r.cap)}%` }}>your cap</i>
              {r.next !== null && r.next > r.cap && (
                <>
                  <span className="ce-next" style={{ left: `${pc(r.next)}%` }} aria-hidden />
                  <i className="ce-next-lab" style={{ left: `${pc(r.next)}%` }}>{nextName}</i>
                </>
              )}
            </span>

            <span className="ce-read">
              {/* ⛔ `--color-disputed` reads 4.02:1 on this panel's tint and the
                  floor at 15px is 4.5 — and `AnimateNumber` renders a LADDER, so
                  the lens measured every digit 0–9 and failed ten strings at
                  once for one colour. The deep step is the one that clears. */}
              <SpringNum value={r.used} size={15} weight={750}
                tone={over ? "var(--color-disputed-deep)" : undefined} />
              <i>of {r.cap} allowed</i>
            </span>
          </div>
        );
      })}
    </div>
  );
}
