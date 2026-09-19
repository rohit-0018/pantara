"use client";
import * as React from "react";
import Link from "next/link";
import { SwipeDeck, type Card } from "./Swipe";
import { LifeMatches, type MatchRow } from "./LifeMatches";
import { Avatar } from "./Picture";

/* ─── ROUND 10 · §AM1 + §AM2 · THE TWO FORMATS, AND THE CHAIN AFTER A YES ────

   §AM1: *"Pantara Life gets two formats: browse, like the market — or swipe."*
   Two formats of ONE set: the same twenty-four matches, the same reasons, the
   same people. A format is a way of reading a list, not a different list, and a
   swipe deck fed from a different query would be a second product hiding inside
   the first.

   ⛔ BROWSE IS THE DEFAULT AND THAT IS NOT A PREFERENCE. Browse is complete in
   the served HTML with every card readable and every control reachable; the
   deck is one card at a time behind a gesture. Standing rule ① says the surface
   is correct before anything fires, so the surface that is correct with no
   JavaScript is the one that is on when you arrive.

   §AM2: *"Swiping right can send a request to schedule a call, which shows up
   as a notification to the other person. If they accept they can return with a
   time, or they can DM."* **Follow that chain all the way.**

   ⛔ WHERE THE CHAIN ACTUALLY ENDS, AND IT IS NOT HERE. The chain is: swipe →
   an ask → their notification → their accept → a time → a room. Four of those
   six are another member's screen and a server this demo does not have. What a
   right-swipe does here is make the ask and then SAY THE WHOLE CHAIN, naming
   the two places it continues in — the Inbox, where their answer arrives, and
   `/call/[id]`, which `BRIEF-11`'s `N2` built and which is where it ends.

   That is the honest amount. A fake notification landing in your own inbox
   three seconds later would demo better and would be a lie about the product's
   own most delicate promise — that the other party has to agree.              */

export function LifeSwipe({ rows }: { rows: MatchRow[] }) {
  const [format, setFormat] = React.useState<"browse" | "swipe">("browse");
  const [asked, setAsked] = React.useState<string[]>([]);

  const cards: Card[] = rows.map((r) => ({
    id: r.handle,
    node: <PersonCard r={r} />,
    /* ⛔ §M7 · their rule decides whether the right verdict is offered at all */
    yesBlocked: r.reach.ok ? undefined : r.reach.why,
  }));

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

      {format === "browse" ? <LifeMatches rows={rows} /> : (
        <>
          <SwipeDeck
            cards={cards}
            yes="Ask for a call"
            no="Not now"
            onYes={(id) => setAsked((a) => (a.includes(id) ? a : [...a, id]))}
            note="Right sends a request to schedule a call. Left passes, costs nothing and can be undone. Arrow keys work too."
          />
          {asked.length > 0 && <Chain handles={asked} rows={rows} />}
        </>
      )}
    </div>
  );
}

/* ⛔ §AM2 · THE CHAIN, STATED. It appears only after a first ask, because a
   description of what happens next is noise until something has happened. */
function Chain({ handles, rows }: { handles: string[]; rows: MatchRow[] }) {
  const names = handles.map((h) => rows.find((r) => r.handle === h)?.name.split(" ")[0] ?? h);
  return (
    <div className="chain">
      <b>{names.length === 1 ? `Asked ${names[0]}` : `Asked ${names.length} people`}</b>
      <ol>
        <li>It arrives as a notification on their side. Nothing is scheduled yet.</li>
        <li>If they accept, they come back with a time — or they message you instead.</li>
        <li>A time makes a room, and the room is where the Clerk can sit if you both want one.</li>
      </ol>
      <span className="chain-where">
        Their answer lands in <Link href="/inbox">your inbox</Link>. A room that exists already looks
        like <Link href="/workroom">the workroom</Link>.
      </span>
    </div>
  );
}

function PersonCard({ r }: { r: MatchRow }) {
  return (
    <div className="pc">
      <div className="pc-head">
        <Avatar handle={r.handle} size={44} />
        <span className="pc-who">
          <b>{r.name}</b>
          <i>{r.place} · <span className="fig">{r.confirmed}</span> confirmed</i>
        </span>
      </div>
      <p className="pc-line">{r.line}</p>
      <span className="pc-why">{r.reason}</span>
      <div className="pc-tags">
        {r.offers.slice(0, 3).map((o) => (
          <span key={o.id} className="pc-tag" style={{ ["--pc-hue" as string]: o.hue }}>{o.label}</span>
        ))}
      </div>
      {/* ⛔ ROUND 15 · §M7 · THEIR CONTACT RULE IS ON THE CARD, and it decides
          what a right swipe DOES rather than decorating a sentence. Before
          this, `life.ts` computed `direct` from `contactable === "anyone"` and
          spent it on the words "or ask them directly" — the rule was read and
          then ignored. `lib/reach.ts` is the one reader now. */}
      <span className="pc-reach" data-shut={r.reach.ok ? undefined : ""}>
        {r.reach.ok ? r.reach.why : r.reach.why}
      </span>
      {r.via.length > 0 && (
        <span className="pc-via">
          {r.reach.route === "introduction"
            ? <>An introduction is the way in — through {r.via.map((v) => v.name).join(", ")}.</>
            : r.reach.route === "closed"
            ? <>Nobody can introduce you here.</>
            : <>Through {r.via.map((v) => v.name).join(", ")}, or ask them directly.</>}
        </span>
      )}
    </div>
  );
}
