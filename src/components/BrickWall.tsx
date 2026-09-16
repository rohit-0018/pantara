import Link from "next/link";
import { StateMark, MemberName, Seal, DomainMark } from "./prim";
import { Deplete } from "./draw";
import { Consideration, BrickCard } from "./brick";
import { DOMAIN_BY_ID, DAY, NOW } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { totalGbp, until, money } from "@/lib/fmt";
import { comparables } from "@/lib/consensus";
import type { Brick } from "@/lib/types";
import { readiness, paySplit } from "@/lib/blocks";
import { BlockCard } from "./block";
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

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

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
export function BrickLead({ b, take }: { b: Brick; take?: boolean }) {
  const h = DOMAIN_HUE[b.domain];
  const u = until(b.deadline);
  const live = b.state === "held" || b.state === "open";
  const totalDays = Math.max(1, Math.round((b.deadline - b.postedAt) / DAY));
  const confirmed = b.state === "verified" || b.state === "settled";
  const comps = comparables(b.domain, b.typeCode).filter((c) => c.brick !== b.code);

  return (
    <Link href={`/brick/${b.code}`} className="bw-lead" style={{ display: "block", height: "100%" }}>
      <div style={{
        height: "100%", borderRadius: "var(--r-card)", overflow: "hidden",
        display: "grid", gridTemplateRows: "auto 1fr", background: "var(--color-surface)",
      }}>
        {/* the picture slot, and the picture is the field */}
        <div style={{ background: h.solid, color: "#fff", padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            <DomainMark id={b.domain} size={22} onSolid />
            <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: "0.02em" }}>{DOMAIN_BY_ID[b.domain].name}</span>
          </span>
          <span className="fig" style={{ fontSize: 11.5, color: "rgba(255,255,255,.86)" }}>{b.code}</span>
        </div>

        <div style={{ padding: "20px 18px 18px", display: "grid", gap: 14, alignContent: "space-between" }}>
          <div style={{ display: "grid", gap: 10 }}>
            <span className="fig" style={{ fontSize: "clamp(30px, 3vw, 42px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>
              {mfig(totalGbp(b.consideration))}
            </span>
            <span className="display" style={{ fontSize: 20, lineHeight: 1.18, letterSpacing: "-0.02em" }}>{b.title}</span>
            {/* the lead earns its extra room the way a newspaper lead earns a
                picture: with something no other item on the page carries. Here
                it is what this TYPE has actually settled at, three real rows. */}
            {comps.length >= 2 && (
              <div style={{ display: "grid", gap: 6, paddingTop: 2 }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  {b.typeCode} has settled at
                </span>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {comps.slice(0, 3).map((c) => (
                    <span key={c.brick} style={{ display: "grid", gap: 1 }}>
                      <span className="fig" style={{ fontSize: 14, fontWeight: 750, letterSpacing: "-0.02em", color: h.deep }}>{mfig(c.gbp)}</span>
                      <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{c.brick}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {live && (
              <div style={{ display: "grid", gap: 5 }}>
                <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} />
                <span style={{ fontSize: 12, color: u.overdue ? "var(--color-disputed)" : "var(--color-ink-3)" }}>
                  {u.overdue ? `${Math.abs(u.days)} days over` : `${u.days} days left`} · <span className="fig">{b.opens}</span> opens
                </span>
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <MemberName handle={b.holder ?? b.issuer} size={13} squareSize={22} noLink />
              {confirmed ? <Seal size={18} title="Both parties ticked it" /> : <StateMark state={b.state} size="sm" />}
            </div>
            {take && b.state === "open" && (
              <span className="bw-take" style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center", height: 38,
                borderRadius: "var(--r-xs)", background: h.solid, color: "#fff", fontSize: 13.5, fontWeight: 650,
              }}>Take this</span>
            )}
          </div>
        </div>
      </div>
    </Link>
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
          <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
          <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{b.code} · {DOMAIN_BY_ID[b.domain].name}</span>
        </span>
        <span style={{ fontSize: 11.5, fontWeight: 650, color: s.deep, background: s.room, borderRadius: "var(--r-pill)", padding: "3px 10px" }}>{s.label}</span>
        <span className="fig" style={{ fontSize: 14, fontWeight: 750, letterSpacing: "-0.02em" }}>{mfig(totalGbp(b.consideration))}</span>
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
export function BrickWall({ bricks, take = false, blocks = [] }: {
  bricks: Brick[]; take?: boolean; blocks?: BlockRoll[];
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
        gridAutoRows: 139, gridAutoFlow: "dense", gap: 12,
      }}>
        {blocks.map((r, i) => (
          <div key={r.block.id} className="bw-cell span2" style={{
            gridRow: "span 3", gridColumn: "span 2", minWidth: 0,
            ["--delay" as string]: `${Math.min(340, i * 26)}ms`,
          }}>
            <BlockCard roll={r} />
          </div>
        ))}
        {tiles.map(({ b, s }, i) => (
          <div key={b.code} className={s.c > 1 ? "bw-cell span2" : "bw-cell"} style={{
            gridRow: `span ${s.r}`, minWidth: 0,
            ["--delay" as string]: `${Math.min(340, (blocks.length + i) * 26)}ms`,
          }}>
            {s.kind === "lead" ? <BrickLead b={b} take={take} /> : <BrickCard b={b} take={take && b.state === "open"} tall={s.r > 1} />}
          </div>
        ))}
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
