"use client";
import * as React from "react";
import Link from "next/link";
import { SwipeDeck, type Card } from "./Swipe";
import { DomainMark, Money } from "./prim";
import { DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { totalGbp, until } from "@/lib/fmt";
import type { Brick } from "@/lib/types";

/* ─── ROUND 10 · §AM3 · SWIPE, ON THE MARKET ─────────────────────────────────

   HIS ASK: *"And swipe is also a way to view the marketplace. You can swipe yes
   and no on bricks or blocks, and set filters for what the feed is giving
   you."* **A third way into the market beside the lenses and the search.**

   ⛔ IT IS A FORMAT AND NOT A LENS, AND THE DIFFERENCE IS THE WHOLE FILING.
   The obvious build is `/market/swipe` alongside the nine lenses, and it would
   be wrong: a LENS is a set of rows — Matched to you, Open now, Marked down —
   and a FORMAT is how you read whatever set you are in. Filing swipe as a tenth
   lens would mean you cannot swipe through Marked down, which is exactly the
   set somebody would most want to flick through.

   So it is a switch, on every set, and **his "set filters for what the feed is
   giving you" is already built**: the market's six filters and nine lenses are
   what the deck is dealt from. A second filter model for the deck would be the
   same product twice.

   ⛔ AND YES/NO ARE NOT THE WORDS. §AM1's clause — *"it carries the Pantara
   functionality, not a dating app's"* — binds here too. A right swipe on a job
   is not a like, it is the market's one verb: you are putting it in front of
   you. Left is "Not for me", which on a job is genuinely useful feedback and
   on a person would be rude, which is why the two decks say different things.*/

export function MarketSwipe({ rows, blocked }: {
  rows: Brick[];
  blocked?: string;
}) {
  const [format, setFormat] = React.useState<"browse" | "swipe">("browse");
  const [kept, setKept] = React.useState<string[]>([]);

  /* ⛔ THE WALL IS NOT A CHILD OF THIS COMPONENT, and that is a correction
     rather than a shortcut. It was passed in as `browse` for one commit, and
     React warned that a child created in the page sat in a list with no key —
     bisected down to `MoreWall`'s children being reconciled as a set once they
     cross a client boundary, which they do not when the page renders them.

     So the wall stays SERVER-rendered where it was, and this switch hides it.
     With no JavaScript the wall is what you get and the switch is inert, which
     is what standing rule ① asks for — better than a wall that exists only
     because a client component chose to render it. */
  React.useEffect(() => {
    const wall = document.querySelector("[data-mkt-wall]");
    if (wall instanceof HTMLElement) wall.hidden = format === "swipe";
    return () => { if (wall instanceof HTMLElement) wall.hidden = false; };
  }, [format]);

  const cards: Card[] = rows.slice(0, 40).map((b) => ({ id: b.code, node: <JobCard b={b} /> }));

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* ⛔ THE LABEL IS GONE. It read "How you read this" beside two pills
          reading Browse and Swipe — four words explaining two words. The group
          keeps its `aria-label`, which is where a name for a control group
          belongs when the control is self-evident on screen. */}
      <div className="fmt">
        <div className="fmt-two" role="group" aria-label="How you read this">
          {(["browse", "swipe"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={format === f}
              className="fmt-opt" data-on={format === f ? "" : undefined}
              onClick={() => setFormat(f)}>
              {f === "browse" ? "Browse" : "Swipe"}
            </button>
          ))}
        </div>
      </div>
      {format === "swipe" && (<>
      <SwipeDeck
        cards={cards}
        yes="Keep it"
        no="Not for me"
        onYes={(id) => setKept((k) => (k.includes(id) ? k : [...k, id]))}
        note={blocked
          ? `Keeping is not taking — you have ${blocked} to clear before you can take anything.`
          : "Keeping puts it in My Work to decide on. Taking it is still a separate tick, on the job's own page."}
      />
      {kept.length > 0 && (
        <div className="chain">
          <b>{kept.length} kept</b>
          <span className="chain-where">
            {kept.map((c, i) => <span key={c}>{i > 0 && ", "}<Link href={`/brick/${c}`}>{c}</Link></span>)}
            {" — "}open one to read the criteria and take it.
          </span>
        </div>
      )}
      </>)}
    </div>
  );
}

function JobCard({ b }: { b: Brick }) {
  const h = DOMAIN_HUE[b.domain];
  const u = until(b.deadline);
  return (
    <div className="pc">
      <div className="pc-head">
        <DomainMark id={b.domain} size={34} />
        <span className="pc-who">
          <b>{DOMAIN_BY_ID[b.domain].name}</b>
          <i className="fig">{b.code}</i>
        </span>
      </div>
      <p className="pc-line">{b.title}</p>
      <span className="pc-why">{b.brief}</span>
      <div className="pc-tags">
        <span className="pc-tag" style={{ ["--pc-hue" as string]: h.deep }}>
          {b.criteria.length} {b.criteria.length === 1 ? "criterion" : "criteria"}
        </span>
        <span className="pc-tag" style={{ ["--pc-hue" as string]: h.deep }}>{u.label}</span>
      </div>
      <span className="pc-money"><Money gbp={totalGbp(b.consideration)} size={24} /></span>
    </div>
  );
}
