"use client";
/* ─── ROUND 24 · H4 · THE ANALYST, WHERE THE WORK IS ────────────────────────

   ⛔ **`BRIEF-24` H4: "the Analyst answers WHERE A MEMBER ASKS IT — on its own
   surface, inside the Studio, and tagged in a post or a reply."** *Two of the
   three existed: `/analyst` and `PostCard`'s tag. A project was the one place a
   member is actually looking at work and had to leave to ask about it.*

   ⛔ **AND IT IS A ROW, NOT A CHAT.** *`AnalystChat` is a surface — turns,
   drafts, provenance panels, a post control — and mounting it inside the Studio
   would put a second page inside a page on the densest surface in the product.*
   **`SUBTRACT BEFORE YOU ADD`:** one field, one answer, and the way onward to
   the full tab carrying the question with it.

   ⚑ **IT READS WHAT THE ASKER MAY SEE AND SAYS SO.** *The scope line is not
   decoration: a figure whose denominator is invisible is the fault this product
   corrects everywhere else, and here the denominator is a visibility rule.*

   MOTION: none. `STILL.md` carries why — an answer computed synchronously from
   local rows does not need to look like it is thinking, which is the argument
   `AnalystChat` already settled in round three.                              */
import * as React from "react";
import Link from "next/link";
import { Label, Btn } from "./prim";
import { type Scope, answerFor, rowsIn, scopeLine } from "@/lib/ask";
import type { AnalystTurn } from "@/lib/types";

export function AskHere({ scope, about, asker }: { scope: Scope; about: string; asker: string }) {
  const [q, setQ] = React.useState("");
  const [turn, setTurn] = React.useState<{ q: string; a: AnalystTurn } | null>(null);
  const n = React.useMemo(() => rowsIn(scope).length, [scope]);

  return (
    <section style={{ display: "grid", gap: 12 }} data-ask-here="">
      <Label>Ask the Analyst about {about}</Label>
      <form
        onSubmit={(e) => { e.preventDefault(); const v = q.trim(); if (v.length > 3) setTurn({ q: v, a: answerFor(v, asker, "here", scope) }); }}
        style={{
          display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center",
          background: "var(--color-surface)", borderRadius: "var(--r-sm)",
          outline: "1px solid var(--color-line-2)", outlineOffset: -1, padding: "10px 12px",
        }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Ask the Analyst about ${about}`}
          placeholder="What does a full audit cost? · Who has delivered security work?"
          style={{
            flex: "1 1 260px", minWidth: 0, border: 0, outline: "none", background: "transparent",
            fontSize: 15, color: "var(--color-ink)", fontFamily: "inherit",
          }} />
        <Btn tone="solid" size="sm" type="submit" disabled={q.trim().length < 4}>Ask</Btn>
      </form>

      {turn && (
        <div className="ah-answer">
          <p>{turn.a.body}</p>
          {turn.a.refusal && <em>{turn.a.refusal}</em>}
          {/* ⛔ THE DENOMINATOR, IN WORDS. `lib/ask.ts` `scopeLine`. */}
          <i className="fig">{scopeLine(scope, n)}</i>
          <Link href={`/analyst?q=${encodeURIComponent(turn.q)}`}>Ask it properly, on its own tab →</Link>
        </div>
      )}
    </section>
  );
}
