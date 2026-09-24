import * as React from "react";
import Link from "next/link";
import { Label, Fig, Money, StateMark, MemberName, Seal, Chip, DomainMark, cx } from "./prim";
import { Deplete, SpringNum } from "./draw";
import { DOMAIN_BY_ID, JURISDICTION_NAME, DAY, NOW } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, ASSET_TONE } from "@/lib/palette";
import { totalGbp, until, ago, date } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";
import type { Brick, ConsiderationPart } from "@/lib/types";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { BlockTie, BlockTag, Waits, PayShape } from "./block";
import { readiness, unlocks } from "@/lib/blocks";

/* ── Consideration. Drawn as a proportioned bar, not written as a list. ─── */
export function Consideration({
  parts, compactMode = true, held = true,
}: {
  parts: ConsiderationPart[]; compactMode?: boolean;
  /* §AA4 · money on a listing NOBODY HAS TAKEN is not held — every market
     footer in this product says so — and this pill said "Held" regardless of
     the job's state. It is held the moment somebody takes it, and committed
     until then. */
  held?: boolean;
}) {
  const total = totalGbp(parts);
  /* the same ramp `/money` uses. A third copy of this map was the reason the
     domain hues leaked onto asset kinds in two places at once. */
  const KIND_HUE = ASSET_TONE;
  if (compactMode) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}
        title={parts.map((p) => `${ASSET_LABEL[p.kind]} · ${p.note}`).join("\n")}>
        <Money gbp={total} size={15} />
        {parts.length > 1 && (
          <span style={{ display: "inline-flex", width: 38, height: 6, borderRadius: "var(--r-pill)", overflow: "hidden", gap: 2 }}>
            {parts.map((p, i) => (
              <span key={i} style={{ flex: p.gbp / (total || 1), background: KIND_HUE[p.kind], borderRadius: "var(--r-pill)" }} />
            ))}
          </span>
        )}
      </span>
    );
  }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 3, height: 14, borderRadius: "var(--r-pill)", overflow: "hidden" }}>
        {parts.map((p, i) => (
          <span key={i} title={`${ASSET_LABEL[p.kind]} · ${p.note}`}
            style={{ flex: p.gbp / (total || 1), background: KIND_HUE[p.kind], borderRadius: "var(--r-pill)", opacity: p.released ? 1 : 0.45 }} />
        ))}
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {parts.map((p, i) => (
          <div key={i} style={{
            display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 12, alignItems: "start",
            padding: "12px 14px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)",
          }}>
            <span style={{ width: 3, height: 14, borderRadius: 2, background: KIND_HUE[p.kind], marginTop: 5 }} />
            <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
              <span style={{ fontSize: 13, fontWeight: 650 }}>{ASSET_LABEL[p.kind]}</span>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{p.note}</span>
              {(p.vesting || p.milestone) && (
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                  {p.vesting && `${p.vesting.months}-month vest · ${p.vesting.cliffMonths}-month cliff`}
                  {p.vesting && p.milestone && " · "}
                  {p.milestone && `Releases on ${p.milestone}`}
                </span>
              )}
            </span>
            <span style={{ display: "grid", gap: 4, justifyItems: "end" }}>
              <Money gbp={p.gbp} size={15} />
              <span style={{
                fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: "var(--r-pill)",
                background: p.released ? "var(--color-verified-room)" : "var(--color-open-room)",
                /* a state solid on its own room: 4.14:1 at 11px. deep writes. */
                color: p.released ? "var(--color-verified-deep)" : "var(--color-open-deep)",
              }}>{p.released ? "Released" : held ? "Held" : "Committed"}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── The brick card ────────────────────────────────────────────────────────
   His note: "a lot of the shapes have the same design, and even though their
   colours are different we could do a lot of stuff with their designs."

   Research: Matter's home (refero b9393287) gets its variety from where the
   block sits inside the card and how much of it the content field occupies, not
   from the frame. So the frame carries the state and the block carries the rest.

   A card's SILHOUETTE is now its state, and you can read a wall of them without
   reading a word:

     open        the top-right corner is cut away — a tab nobody has taken
     held        that corner is filled by a solid tab carrying the holder
     delivered   a foot across the bottom, waiting for somebody to confirm it
     verified    the confirmation strike down the left edge, corners closed
     settled     the same, and the card sits on the sunk ground: finished
     disputed    a fracture across the card, hatched: frozen
     expired     a torn top edge, and the card is shorter
     returned    the same tear, and it went back

   On top of that: money sets the card's span — a job over £100,000 takes two
   columns, because the biggest thing on a wall should be the biggest number on
   it. Age thickens the left rule. A marked-down job wears its cut. */

const CUT = 22;

/* A torn top edge, as a polygon rather than a mask: masks composite differently
   across engines and this has to be the same shape everywhere. Fourteen teeth,
   nine pixels deep. */
const TEAR = (() => {
  const n = 14, d = 9;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    pts.push(`${((i / n) * 100).toFixed(2)}% ${i % 2 ? "0px" : `${d}px`}`);
  }
  return `polygon(${pts.join(", ")}, 100% 100%, 0 100%)`;
})();

export function BrickCard({
  b, counterparty, showDeadline = true, wide, take, tall, blockedBy,
}: { b: Brick; counterparty?: string; showDeadline?: boolean; wide?: boolean; take?: boolean; tall?: boolean;
  /* ⛔ §3 · the code of the job standing between you and taking anything. The
     control renders either way — a refusal teaches the rule, an absence teaches
     nothing. See the note on `BrickLead`. */
  blockedBy?: string }) {
  const h = DOMAIN_HUE[b.domain];
  const u = until(b.deadline);
  const who = counterparty ?? (b.holder && b.holder !== b.issuer ? b.holder : b.issuer);
  const live = b.state === "held" || b.state === "open";
  const confirmed = b.state === "verified" || b.state === "settled";
  const torn = b.state === "expired" || b.state === "returned";
  const frozen = b.state === "disputed";
  const totalDays = Math.max(1, Math.round((b.deadline - b.postedAt) / DAY));
  const ageDays = Math.max(0, Math.round((NOW - b.postedAt) / DAY));
  const rule = b.state === "open" ? Math.min(9, 4 + Math.floor(ageDays / 30)) : confirmed ? 5 : 4;

  /* The silhouette. A cut corner for a job nobody has taken; a torn top for one
     that went back. Everything else keeps its whole rectangle. */
  const clip =
    b.state === "open" || b.state === "held"
      ? `polygon(0 0, calc(100% - ${CUT}px) 0, 100% ${CUT}px, 100% 100%, 0 100%)`
      : torn ? TEAR
      : undefined;

  return (
    /* ⛔ ROUND ELEVEN · FB1 · THE CARD IS A STRETCHED LINK, NOT AN ANCHOR
       WRAPPING EVERYTHING. It was `<Link>` around the whole card, which made
       every nested door impossible — measured in B7, where defaulting the
       block pill to a link produced an anchor inside an anchor and a
       hydration error on five routes. The card still opens the job from
       anywhere; the pill is now its own tab stop with its own destination. */
    <div className="card-link" style={{ display: "block", height: "100%" }}>
      <Link href={`/brick/${b.code}`} className="stretch" aria-label={`${b.code} · ${b.title}`} />
      <div className="hoverable" style={{
        background: b.state === "settled" ? "var(--color-sunk)" : "var(--color-surface)",
        borderRadius: "var(--r-card)", padding: 18,
        display: "grid", gap: 13, alignContent: tall ? "space-between" : "start", height: "100%",
        position: "relative", overflow: "hidden",
        clipPath: clip,
        paddingTop: torn ? 28 : 18,
        paddingBottom: b.state === "delivered" ? 26 : 18,
      }}>
        {/* THE CONFIRMATION STRIKE. A job both parties ticked carries the
            mark's own passage on its edge — persimmon into confirm green — and
            draws it from the top on arrival. That gradient appears nowhere else. */}
        <span aria-hidden className={confirmed ? "strike" : undefined} style={{
          position: "absolute", left: 0, top: 0, bottom: 0, width: rule,
          background: confirmed ? "linear-gradient(180deg, var(--color-brand), var(--color-verified))" : h.solid,
          transformOrigin: "top center",
        }} />

        {/* §AD6 · THE TIE. Relume's sitemap (refero 145ca264) hangs a node's
            place in the structure off stubs on its own box; these run out of
            the left rule. Top stub: something comes before. Bottom stub:
            something waits behind. A solo brick has neither. */}
        <BlockTie before={b.dependsOn.length > 0} after={unlocks(b.code).length > 0}
          hue={h.solid} waiting={readiness(b).state === "waiting"} />

        {/* The fold. An open job's corner is turned down — the underside shows,
            in the field's own colour, so a takeable job reads as takeable from
            across a wall. A held job's fold is filled solid: taken. */}
        {(b.state === "open" || b.state === "held") && (
          <span aria-hidden style={{
            position: "absolute", right: 0, top: 0, width: CUT, height: CUT,
            background: b.state === "held" ? STATE_HUE.held.solid : h.room,
            clipPath: "polygon(0 0, 100% 100%, 0 100%)",
          }} />
        )}

        {/* delivered: a foot across the bottom, waiting on the other party */}
        {b.state === "delivered" && (
          <span aria-hidden className="grow-x" style={{
            position: "absolute", left: 0, right: 0, bottom: 0, height: 8,
            background: STATE_HUE.delivered.solid, transformOrigin: "left center",
          }} />
        )}

        {/* disputed: a fracture, hatched. Nothing moves in either direction. */}
        {frozen && (
          <span aria-hidden style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            background: "repeating-linear-gradient(-38deg, color-mix(in srgb, var(--color-disputed) 12%, transparent) 0 7px, transparent 7px 18px)",
          }} />
        )}

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, paddingLeft: 6, paddingRight: b.state === "open" || b.state === "held" ? CUT : 0 }}>
          <DomainMark id={b.domain} size={28} />
          <StateMark state={b.state} size="sm" />
        </div>
        <div style={{ display: "grid", gap: 5, paddingLeft: 6 }}>
          <span style={{
            fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.3,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>{b.title}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", flex: "0 0 auto" }}>{b.code}</span>
            <BlockTag b={b} />
          </div>
          <Waits b={b} />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, paddingLeft: 6 }}>
          <Consideration parts={b.consideration} />
          {confirmed && <Seal size={17.5} title="Both parties ticked it" />}
        </div>
        {/* §AF2 · what lands before the work does, without reading a paragraph */}
        {live && <div style={{ paddingLeft: 6 }}><PayShape parts={b.consideration} /></div>}
        {showDeadline && live && (
          <div style={{ display: "grid", gap: 6, paddingLeft: 6 }}>
            <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} over={u.overdue ? Math.abs(u.days) : 0} />
            <span style={{ fontSize: 11.5, color: u.overdue ? "var(--color-disputed-deep)" : "var(--color-ink-3)" }}>
              {u.overdue ? `${Math.abs(u.days)} days over` : `${u.days} days left`}
            </span>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, paddingLeft: 6 }}>
          {/* ⛔ ROUND 29 · N4 · INSIDE A `.card-link`, THE DOOR IS A COVER AND THE
            PERSON CAN BE THEIR OWN. *`noLink` was correct while a card's
            anchor WRAPPED its content; `globals.css` has carried `.over`
            — "anything inside the card that is its own door" — since
            round 16, and nothing here used it for a person.* */}
              <span className="over"><MemberName handle={who} size={13} squareSize={20} /></span>
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
            <span className="fig">{b.opens}</span> opens
          </span>
        </div>
        {/* §INVENTED · claim from the wall. Only where it is actually takeable,
            and the caller has already asked whether this member is barred. */}
        {(take || blockedBy) && b.state === "open" && (
          /* ⛔ ROUND 10 · A REFUSAL KEEPS ITS WORDS AND LOSES ITS BOX, and the
             count is why. Driven on /market: **thirteen cards carried a filled
             control reading "Clear DS-0199"** — one sentence, thirteen boxes,
             about a fact the page already states once at the top with the three
             overdue jobs named and linked.

             `BRIEF-9V`'s rule stands and is not being reversed: the control
             renders either way, because a refusal teaches the rule and an
             absence teaches nothing. What changes is that the VERB gets a
             ground and the refusal does not — which is this round's own rule,
             that a ground is a distinction and belongs on the thing a reader is
             scanning for. Nobody scans a wall for thirteen identical refusals. */
          <span className="bw-take" data-blocked={blockedBy ? "" : undefined} style={{
            marginLeft: 6, display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 34,
            padding: blockedBy ? "0 2px" : "0 9px", textAlign: "center", lineHeight: 1.2,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%",
            borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: blockedBy ? 550 : 650,
            background: blockedBy ? "transparent" : h.room,
            color: blockedBy ? "var(--color-ink-3)" : h.deep,
          }}>{blockedBy ? `Clear ${blockedBy}` : "Take this"}</span>
        )}
      </div>
    </div>
  );
}

/** How many columns this job takes. The biggest number on a wall gets the
    biggest card — over £100,000 spans two. */
export function brickSpan(b: Brick): number {
  return b.consideration.reduce((s, p) => s + p.gbp, 0) >= 100_000 ? 2 : 1;
}

/* A compact row for dense lists, still coloured and still not a table. */
export function BrickRow({ b, counterparty, dense, hideBlock }: { b: Brick; counterparty?: string; dense?: boolean; hideBlock?: boolean }) {
  const h = DOMAIN_HUE[b.domain];
  const who = counterparty ?? (b.holder && b.holder !== b.issuer ? b.holder : b.issuer);
  const u = until(b.deadline);
  return (
    /* ⛔ FB1 · the row takes the same treatment as the card, for the same
       reason: its block pill has to be a door. */
    <div className="card-link">
      <Link href={`/brick/${b.code}`} className="stretch" aria-label={`${b.code} · ${b.title}`} />
      {/* Three cells, not five. The state, the price and the clock travel
          together as one group, so on a phone they drop to a second line
          BESIDE the title's column rather than crushing it to two letters. */}
      <div className="brick-row hoverable" style={{
        position: "relative", overflow: "hidden",
        display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto",
        gap: 14, alignItems: "center", padding: "12px 16px", borderRadius: "var(--r-sm)",
        background: "var(--color-surface)",
      }}>
        <BlockTie before={b.dependsOn.length > 0} after={unlocks(b.code).length > 0}
          hue={h.solid} waiting={readiness(b).state === "waiting"} />
        <DomainMark id={b.domain} size={30} />
        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
          <span style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", flex: "0 0 auto" }}>{b.code}</span>
            <span className="over"><MemberName handle={who} size={11.5} squareSize={16} /></span>
            {!hideBlock && <span className="hide-sm" style={{ minWidth: 0 }}><BlockTag b={b} size={11.5} /></span>}
          </span>
        </span>
        <span className="brick-row-meta" style={{ display: "flex", alignItems: "center", gap: 14, flex: "0 0 auto" }}>
          <StateMark state={b.state} size="sm" />
          <Consideration parts={b.consideration} />
          <span style={{ fontSize: 11.5, color: u.overdue ? "var(--color-disputed-deep)" : "var(--color-ink-3)", minWidth: 42, textAlign: "right" }}>
            {["verified", "settled", "returned"].includes(b.state) ? "—" : u.overdue ? `${Math.abs(u.days)}d over` : `${u.days}d`}
          </span>
        </span>
      </div>
    </div>
  );
}

export function BrickCompact({ b, note }: { b: Brick; note?: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <BrickCard b={b} />
      {note}
    </div>
  );
}

export function Deadline({ ms, state }: { ms: number; state: Brick["state"] }) {
  const u = until(ms);
  if (["verified", "settled", "returned"].includes(state))
    return <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>—</span>;
  return (
    /* ⛔ solid fills, deep writes. Crimson as TYPE measures 3.73:1 on its own
       room and 4.06 on paper — under the floor on the word that tells a member
       a job is past its date, which is the one word on a row that has to be
       read. The state colour is unchanged; this is its writing step. */
    <span style={{ fontSize: 13, fontWeight: 600, color: u.overdue ? "var(--color-disputed-deep)" : "var(--color-ink-2)", whiteSpace: "nowrap" }}>
      {u.overdue ? `${Math.abs(u.days)}d over` : `${u.days}d left`}
    </span>
  );
}

export function DomainTag({ id }: { id: Brick["domain"] }) { return <DomainMark id={id} withName />; }
export const BRICK_COLS = "";
export function BrickHead() { return null; }
