import Link from "next/link";
import { StateMark, MemberName, Seal, DomainMark } from "./prim";
import { SpringNum } from "./draw";
import { Deplete } from "./draw";
import { Consideration, BrickCard } from "./brick";
import { DOMAIN_BY_ID, DAY, NOW } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { totalGbp, until } from "@/lib/fmt";
import { comparables } from "@/lib/consensus";
import type { Brick } from "@/lib/types";
import { readiness, paySplit } from "@/lib/blocks";
import { BlockCard } from "./block";
import { canView } from "@/lib/viewbar";

import type { BlockRoll } from "@/lib/blocks";

/* THE WALL — three kinds of object, not one tile in twelve colours.

   His third time asking: "there is still a lack of variety in designs of the
   bricks, and they all look plain… even when you scroll down it's just a field
   of the same shapes with different colours." He was right, and the reason is
   that the silhouette varied while the COMPOSITION never did — every card ran
   mark, state, title, code, money, drain, person, opens, in that order, at that
   density, whatever the job was worth.

   Reference, image opened: The Washington Post front page (refero screen
   78420fe9). A newspaper solves exactly this problem — one page, hundreds of
   items, wildly different importance — and it solves it with THREE DENSITIES
   and almost no chrome:
     · the LEAD carries an image, a large headline and a caption, and it is the
       only thing on the page with a picture;
     · the COLUMN items carry a byline above a medium headline and a small
       portrait beside it;
     · the BRIEFS are a headline and nothing else, separated by 1px rules.
   There are no cards. Hierarchy is scale, rule and whitespace.

   Here the "image" is the field's own colour — the one thing this product has
   that a newspaper does not — and the three densities are:
     LEAD   · £100k and over, or the most-watched job in the set
     CARD   · the middle, and most of the wall
     BRIEF  · under £5k, or already settled: one ruled line, no tile

   §INVENTED · a card's WIDTH comes from its money and its HEIGHT from its time.
   A job worth £200k spans two columns; a job with under a week left spans two
   rows. So a wall of work has a silhouette, and the silhouette is the market:
   tall narrow cards are the things about to expire, wide ones are the things
   worth the most. Reverse by returning {c: 1, r: 1} from `shapeOf`.

   §INVENTED · you can take a job from the wall. A card you are eligible for
   grows a Take control on hover, so claiming does not require opening the job
   first. It respects the overdue block, so it is absent when you are barred. */


export type Shape = "lead" | "card" | "brief";

export function shapeOf(b: Brick, topOpens: number): { kind: Shape; c: number; r: number } {
  const gbp = totalGbp(b.consideration);
  const days = Math.round((b.deadline - NOW) / DAY);
  const live = b.state === "open" || b.state === "held";

  if (b.state === "settled" || b.state === "expired" || gbp < 5_000) return { kind: "brief", c: 2, r: 1 };
  if (gbp >= 100_000 || (topOpens > 0 && b.opens >= topOpens)) return { kind: "lead", c: 2, r: 3 };
  /* money widens, time lengthens — the row unit is half a card, so a normal
     job is two units tall and one about to expire is three.
     §AD6 · and a job that is WAITING carries a line naming what it waits on, so
     it takes another unit. The wall's cells are a fixed height; a card that
     says more has to be given room to say it rather than clipping its own
     holder's name, which is what `walk` rule 4 caught. */
  const extra = (readiness(b).state === "waiting" ? 1 : 0) + (paySplit(b.consideration).upfront > 0 ? 1 : 0);
  return { kind: "card", c: gbp >= 40_000 ? 2 : 1, r: (live && days <= 7 ? 3 : 2) + extra };
}

/* ── the lead. The only object on the wall with a colour field on it. ───── */
/* ⛔ ROUND THREE §3 · THE MARKET'S ONE VERB DID NOT EXIST ANYWHERE IN THE
   PRODUCT. `document.querySelectorAll('.bw-take').length` → 0 on /market, all
   nine lenses, at 1440 and 390, at rest and under hover. Not hidden — NOT IN THE
   DOM. `canTakeWork("ines")` returns blocked on three overdue jobs, the oldest
   250 days over, and every caller passed `take={!block.blocked}`. So one seed
   member's backlog switched the verb off on 70 open listings across ten routes
   at once, and every individual guard was correct, which is why a code review
   would never find it. A market you cannot buy from is a catalogue.

   The control always renders. When you are blocked it renders AS ITS OWN
   REFUSAL — naming the job that is blocking you and linking to it — so the rule
   is learned from the object rather than from an absence. Standing rule 7: a
   refusal names its own clause, and it is a condition on the read, not a
   caption over one that already happened.

   Reference, image opened: Mercury transactions (refero screen
   `a8eed6a7-2f5a-4e25-a7f4-7c9b1cb29318`) — a full-width ledger where every row
   carries its own live controls AT REST, nothing behind hover. Taken: the
   at-rest control. Not taken: its palette, its density, its dropdowns. */
export function BrickLead({ b, take, blockedBy }: { b: Brick; take?: boolean; blockedBy?: string }) {
  const h = DOMAIN_HUE[b.domain];
  const u = until(b.deadline);
  const live = b.state === "held" || b.state === "open";
  const totalDays = Math.max(1, Math.round((b.deadline - b.postedAt) / DAY));
  const confirmed = b.state === "verified" || b.state === "settled";
  const comps = comparables(b.domain, b.typeCode).filter((c) => c.brick !== b.code);

  /* ⛔ ROUND 16 · J3 · THE LEAD CARD STOPS BEING AN ANCHOR, AND IT IS THE THIRD
     PLACE THIS SAME FAULT HAS BEEN FOUND. `§FB1` found it on the block pill and
     fixed the brick card. `§M8` never looked. Here the whole card is a `<Link>`
     to its own job while carrying, inside it, THE CODES OF THREE OTHER JOBS —
     the comparables that say what this type has settled at. An anchor cannot
     live inside an anchor, so those three could not be doors, and pressing one
     opened the card's own brick instead. `npm run job` counted eleven of them
     on the market alone.

     ⚑ AND THE COMPARABLES ARE THE PART OF THIS CARD WORTH PRESSING. "PROTO.
     BRIDGE has settled at £38.0k, £12.7k, £618k" is a claim about three real
     jobs, and a reader who wants to know whether this price is fair wants to
     open one of them. The card keeps its whole-area door as a stretched anchor
     the content now paints under; the three codes rise above it with `.over`
     and go where they say. */
  return (
    <div className="card-link bw-lead" style={{ display: "block", height: "100%" }}>
      <Link href={`/brick/${b.code}`} className="stretch" aria-label={`${b.code} · ${b.title}`} />
      <div style={{
        height: "100%", borderRadius: "var(--r-card)", overflow: "hidden",
        display: "grid", gridTemplateRows: "auto 1fr", background: "var(--color-surface)",
        position: "relative", ["--bw-hue" as string]: h.solid,
      }}>
        {/* the picture slot, and the picture is the field */}
        {/* ⛔ ROUND THREE · THE PICTURE SLOT IS THE FIELD, AND IT CARRIES TEXT.
            `h.solid` with white on it measured 2.6:1 for the field's name and
            2.31:1 for the code across the pale half of the twelve. Solid fills;
            deep writes — the same call the flow canvas and the SEO findings
            already make, and the picture is still unmistakably the field. */}
        {/* ⛔ ROUND 9V · V-F3 · the arming rule. It is `scaleY(0.001)` at rest
            and it carries NO INFORMATION when still — the card's field is
            already named in its header and drawn by its mark, so this adds
            emphasis to something already said rather than hiding it. V-H1's
            rule is about a `from` frame holding a FIGURE; this holds nothing. */}
        <span aria-hidden className="bw-arm" />
        <div style={{ background: h.deep, color: "#fff", padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            <DomainMark id={b.domain} size={22} />
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.02em" }}>{DOMAIN_BY_ID[b.domain].name}</span>
          </span>
          {/* not a transparent copy — SYSTEM-9 §②, and opacity on ink is a
              contrast change the lens folds in */}
          <span className="fig" style={{ fontSize: 11.5, color: "#fff" }}>{b.code}</span>
        </div>

        <div style={{ padding: "20px 18px 18px", display: "grid", gap: 14, alignContent: "space-between" }}>
          <div style={{ display: "grid", gap: 10 }}>
            {/* ⛔ ROUND 9V · V-F1 · THE LEAD CARD'S PRICE IS THE LARGEST FIGURE
                ON THE MARKET AND IT WAS A STRING. `BrickWall` is read by the
                market, all nine lenses, the venture pages and the block pages,
                so this and the two below it are V-F1 reaching six surfaces from
                one file. `SpringNum` keeps the product's own compact formatter —
                "£68.1k", not Intl's "68K". */}
            <SpringNum value={totalGbp(b.consideration)} prefix="£" compact display
              size={32} weight={800} />
            <span className="display" style={{ fontSize: 20, lineHeight: 1.18, letterSpacing: "-0.02em" }}>{b.title}</span>
            {/* the lead earns its extra room the way a newspaper lead earns a
                picture: with something no other item on the page carries. Here
                it is what this TYPE has actually settled at, three real rows. */}
            {comps.length >= 2 && (
              <div style={{ display: "grid", gap: 6, paddingTop: 2 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  {b.typeCode} has settled at
                </span>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {comps.slice(0, 3).map((c) => (
                    <Link key={c.brick} href={`/brick/${c.brick}`} className="over hoverable"
                      style={{ display: "grid", gap: 1 }}>
                      <SpringNum value={c.gbp} prefix="£" compact size={13} weight={750} tone={h.deep} />
                      <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{c.brick}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {live && (
              <div style={{ display: "grid", gap: 5 }}>
                <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} over={u.overdue ? Math.abs(u.days) : 0} />
                <span style={{ fontSize: 11.5, color: u.overdue ? "var(--color-disputed-deep)" : "var(--color-ink-3)" }}>
                  {u.overdue ? `${Math.abs(u.days)} days over` : `${u.days} days left`} · <SpringNum value={b.opens} size={11.5} weight={600} tone="inherit" /> opens
                </span>
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              {/* ⛔ ROUND 29 · N4 · THE PERSON IS THEIR OWN DOOR, ABOVE THE
                  CARD'S STRETCH. *`noLink` was right while the card's anchor
                  wrapped everything and wrong the moment `.card-link` made the
                  door a COVER — `globals.css` has carried `.over` for "anything
                  inside the card that is its own door" since round 16.* */}
              <span className="over" style={{ minWidth: 0, overflow: "hidden" }}>
                <MemberName handle={b.holder ?? b.issuer} size={13} squareSize={22} />
              </span>
              {confirmed ? <Seal size={18} title="Both parties ticked it" /> : <StateMark state={b.state} size="sm" />}
            </div>
            {b.state === "open" && (take || blockedBy) && (
              <span className="bw-take" data-blocked={blockedBy ? "" : undefined} style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 38,
                padding: "0 10px", textAlign: "center", lineHeight: 1.2,
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650,
                background: blockedBy ? "var(--color-sunk)" : h.deep,
                color: blockedBy ? "var(--color-ink-2)" : "#fff",
              }}>{blockedBy ? `Clear ${blockedBy} first` : "Take this"}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── the brief. A ruled line, the way a newspaper sets its shorts. ──────── */
export function BrickBrief({ b }: { b: Brick }) {
  const h = DOMAIN_HUE[b.domain];
  const s = STATE_HUE[b.state];
  return (
    <Link href={`/brick/${b.code}`} className="bw-brief" style={{ display: "block" }}>
      <div style={{
        display: "grid", gridTemplateColumns: "4px minmax(0,1fr) auto auto", gap: 12, alignItems: "center",
        padding: "13px 14px 13px 0", borderBottom: "1px solid var(--color-line-2)",
      }}>
        <span aria-hidden style={{ width: 4, height: 22, borderRadius: "var(--r-pill)", background: h.solid, display: "block" }} />
        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{b.code} · {DOMAIN_BY_ID[b.domain].name}</span>
        </span>
        <span style={{ fontSize: 11.5, fontWeight: 650, color: s.deep, background: s.room, borderRadius: "var(--r-pill)", padding: "3px 10px" }}>{s.label}</span>
        <SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={13} weight={750} />
      </div>
    </Link>
  );
}

/* ── the wall itself ────────────────────────────────────────────────────── */
/* §AD5/§AD6 · BOTH KINDS OF WORK, SIDE BY SIDE ON ONE WALL.
   A block is not a fourth density of brick — it is a different object, and it
   is drawn on the dark ground so a project never reads as a large job. Blocks
   lead the wall because a project is the thing you decide about first; the
   solo bricks follow, unchanged. */
/* ── §AL1 · a job that is there and barred to you ────────────────────────────
   It shows the FIELD, the money BAND and the bar — everything needed to decide
   whether the bar is worth clearing. It does not show the title, the brief, the
   issuer or the criteria, because those are the job and the bar exists to
   withhold the job. A locked row that leaked its title would make the bar
   decorative.

   ⛔ AND IT IS THE ONLY CARD ON THE WALL WITH NO GROUND. Every other tile is a
   surface; this one is the paper with a dashed edge, which is the same language
   `components/Prior.tsx` uses for a claim nobody stood behind — here reversed:
   there, evidence nobody checked; here, a job nobody has let you read. Both are
   things the product declines to dress as ordinary. */
function Barred({ b, v }: { b: Brick; v: { needDelivered: number; needStanding: number } }) {
  const h = DOMAIN_HUE[b.domain];
  const band = totalGbp(b.consideration);
  const rounded = band >= 100_000 ? "over £100k" : band >= 40_000 ? "£40k–£100k" : band >= 10_000 ? "£10k–£40k" : "under £10k";
  return (
    /* ⛔ SOLID FILLS, DEEP WRITES — the rule this codebase has recorded five
       times and the contrast gate caught me breaking a sixth: the field's name
       in `solid` on paper measured 2.48:1 against a 4.5 floor at 11.5px. The
       dashed EDGE is the solid, because an edge is a fill; the WORD is the
       deep. */
    <div className="bw-barred" style={{ ["--bw-hue" as string]: h.solid, ["--bw-ink" as string]: h.deep }}>
      <span className="bw-barred-top">
        <DomainMark id={b.domain} size={20} />
        <span>{DOMAIN_BY_ID[b.domain].name}</span>
      </span>
      <span className="bw-barred-say">A job you cannot read yet</span>
      <span className="bw-barred-band">{rounded}</span>
      <span className="bw-barred-need">
        {v.needDelivered > 0 && <><span className="fig">{v.needDelivered}</span> more confirmed</>}
        {v.needDelivered > 0 && v.needStanding > 0 && <i> and </i>}
        {v.needStanding > 0 && <><span className="fig">{v.needStanding}</span> more standing</>}
      </span>
    </div>
  );
}

/* ⛔ ROUND 26 · K4 · `canView` DECIDES WHETHER A ROW'S TERMS ARE READABLE, and
   it was asked on the protagonist's behalf — so a wall of sixty cards showed
   every member exactly what SHE may read, which is both a leak and a refusal in
   the same line. */
export function BrickWall({ bricks, take = false, blocks = [], blockedBy, me }: {
  bricks: Brick[]; take?: boolean; blocks?: BlockRoll[]; blockedBy?: string; me: string;
}) {
  const topOpens = bricks.length ? Math.max(...bricks.map((x) => x.opens)) : 0;
  const shaped = bricks.map((b) => ({ b, s: shapeOf(b, topOpens) }));

  /* the briefs gather at the foot, the way shorts gather in a column, rather
     than punching holes in the middle of the wall */
  const tiles = shaped.filter((x) => x.s.kind !== "brief");
  const briefs = shaped.filter((x) => x.s.kind === "brief").map((x) => x.b);

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <div className="bw" style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(206px, 1fr))",
        /* ⛔ ROUND THREE §3 · 139 WAS THE HEIGHT OF A CARD WHOSE VERB WAS
           HIDDEN. `.bw-take` was `max-height: 0` at rest and only opened on
           hover, so the row height was measured against a card that was missing
           its own control. With the control visible at rest — which is what
           standing rule 1 requires and what makes it reachable by a keyboard —
           `walk` rule 4 immediately found 25 clipped cells across the market
           routes, 35 to 41px lost each. The row is the height of the card it
           actually draws — 158 rather than the 181 my first attempt used,
           because the block cards span two rows and every pixel added to a row
           is added twice to them: 181 put 200px of void inside the three
           largest objects on the wall, which is the fault at the other end of
           the same measurement. The control is one line instead. */
        /* ⛔ ROUND 10 · §AL · 12 to 15. Two locked tiles arrived on this wall
           and `whitespaceShare` fell five thousandths — a barred tile is four
           short lines in a small box, which is denser per pixel than the card
           it replaced. The wall gives the gap back. */
        gridAutoRows: 158, gridAutoFlow: "dense", gap: 15,
      }}>
        {blocks.map((r, i) => (
          <div key={r.block.id} className="bw-cell span2" style={{
            gridRow: "span 3", gridColumn: "span 2", minWidth: 0,
            ["--delay" as string]: `${Math.min(340, i * 26)}ms`,
          }}>
            <BlockCard roll={r} />
          </div>
        ))}
        {tiles.map(({ b, s }, i) => {
          /* ⛔ ROUND 10 · §AL1 · ONE QUESTION, ASKED HERE, ANSWERED FOR EVERY
             SURFACE. `BrickWall` is the market, all nine lenses, the venture
             pages and the block pages — so a job barred to this reader is
             barred on all of them from one call, which is §AL2's "work out
             what else this touches" answered by construction rather than by a
             list. `lib/viewbar.ts` carries why a barred row is DRAWN and not
             dropped.

             ⛔ AND IT TAKES THE SMALL SHAPE. `shapeOf` sizes a tile by MONEY,
             and the largest jobs are exactly the ones an issuer bars — so the
             first version gave a four-line locked card the 2×3 lead slot and
             drew 400px of empty dashes. A tile is sized by what it SAYS, and a
             barred one says a quarter as much. */
          const v = canView(b, me);
          const c = v.ok ? s.c : 1, r = v.ok ? s.r : 2;
          return (
            <div key={b.code} className={c > 1 ? "bw-cell span2" : "bw-cell"} style={{
              gridRow: `span ${r}`, minWidth: 0,
              ["--delay" as string]: `${Math.min(340, (blocks.length + i) * 26)}ms`,
            }}>
              {!v.ok ? <Barred b={b} v={v} />
                : s.kind === "lead"
                  ? <BrickLead b={b} take={take} blockedBy={blockedBy} />
                  : <BrickCard b={b} take={take && b.state === "open"} blockedBy={blockedBy} tall={s.r > 1} />}
            </div>
          );
        })}
      </div>

      {briefs.length > 0 && (
        <div style={{ display: "grid", gap: 8 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            In brief — {briefs.length} smaller and settled
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", columnGap: 30 }}>
            {briefs.map((b) => <BrickBrief key={b.code} b={b} />)}
          </div>
        </div>
      )}
    </div>
  );
}
