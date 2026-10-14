"use client";
import * as React from "react";
import Link from "next/link";

/* ─── ROUND 30 · M2 · WHAT A MEMBER READS WHEN SOMETHING BREAKS ─────────────

   **THE ROW'S END:** *"a member who hits a missing page, a stale link or a
   server fault sees a Pantara page that says what happened and offers a way
   onward."*

   ⚑ **refero `screens` · Medium's 404 · `27acaebf-1c90-4b68-9dfa-f5c7d7397544`,
   IMAGE OPENED:** *the whole product header stays — logo, search, every
   control — then a small eyebrow `PAGE NOT FOUND`, a muted figure, a sentence
   in the product's own voice, a quiet underlined `Home`, and **then a grid of
   real stories**.* ⛔ **THE LESSON IS THE LAST PART: the page is not a dead
   end.** *It is the product with one thing missing.*

   | taken | ⛔ refused, and why |
   |---|---|
   | the chrome survives; the eyebrow names the state; the way on is a quiet link, not a filled button | ⛔ **the joke** — *"Out of nothing, something."* `VOICE.md`, and a line that could be on any product |
   | **real places below it**, so the page continues | ⛔ **the monumental `404`** — *a figure in this product means something a reader can act on; a big status code is a number nobody can use* |

   ⛔ **THIS FILE IS `"use client"` BECAUSE `error.tsx` MUST BE**, and `Shell` is
   server-only — it reaches `lib/db/reached` through `FellBack`. *So the shared
   half is the words and the shape; the chrome around them differs by depth, and
   `app/not-found.tsx` explains why.*                                        */
export function Broke({ eyebrow, says, detail, children }: {
  eyebrow: string; says: string; detail: string; children?: React.ReactNode;
}) {
  return (
    <div className="broke">
      <span className="broke-eyebrow">{eyebrow}</span>
      <h1 className="display broke-says">{says}</h1>
      <p className="broke-detail">{detail}</p>
      <div className="broke-on">{children}</div>
    </div>
  );
}

/** ⚑ THE PLACES A MEMBER CAN ALWAYS GET TO, WHICH IS THE HALF THAT MAKES THIS
 *  NOT A DEAD END. *Medium puts real stories under its 404; this product's
 *  equivalent is the places it already has — and they are hard-coded here
 *  rather than derived, because a boundary that reads the record is a boundary
 *  that can throw while reporting that something threw.* */
export function Ways() {
  const WAYS = [
    { href: "/", name: "Home", what: "what is waiting on you" },
    { href: "/market", name: "The Market", what: "work people are asking for" },
    { href: "/work", name: "My Work", what: "what you hold and what you owe" },
    { href: "/help", name: "Help", what: "and how to reach a person" },
  ];
  return (
    <ul className="broke-ways">
      {WAYS.map((w) => (
        <li key={w.href}>
          <Link href={w.href}>
            <b>{w.name}</b>
            <span>{w.what}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
