// The picture face of a job's post on the Market feed (hamilton/uiexperiment): the card's chosen moving picture (or, by default, its field's colours, still) with
// the field and its shape (solo or a project's) at the top, the clock at the top right, the title large over a dark fade at the foot,
// and the money under it. Drawn the same in the feed and in the Post a job preview, so what a poster picks is what the market sees.
// The foot fades into the theme's ground and its words take the theme's ink (--face-fade, --face-ink in globals.css).
// A job nobody can take any more, or this viewer cannot, is locked: the picture goes dark and nearly grey under a lock and the word for it. White ink whatever the theme.
import { FieldMark, type Hue } from "@/ui/proto";
import { cardGround } from "../card-bg";
import { CardMotion } from "../card-bg/CardMotion";

/** The chips at the top share the field mark's corner (7px) plus the 4px they hold it in, so the mark sits snug in its chip. */
const CHIP = "inline-flex items-center rounded-[11px] h-[30px] text-[12px] font-semibold text-white backdrop-blur-md";

export function PostFace({ cardBg, code, hue, fieldId, fieldName, title, money, corner, tag, locked, lockedWhy, compact = false, wide = false, className }: {
  cardBg: number | string | null | undefined; /** the job's code: which of the default's three designs a card with no picture wears (none: the first) */ code?: string | null;
  hue: Hue; fieldId: string; fieldName: string; title: React.ReactNode;
  /** the price, drawn large under the title */ money?: React.ReactNode;
  /** top right: how long is left, and the clock bar under it */ corner?: React.ReactNode;
  /** beside the field: Solo job or Project job */ tag?: React.ReactNode;
  /** the word for a job nobody can take any more ("Taken", "Paid"), or that this viewer cannot ("Locked for you"): drawn across the middle under a lock */ locked?: string | null;
  /** under that word, what the job asks that the viewer lacks ("Needs the SRA licence") */ lockedWhy?: string;
  /** the grid's size: a smaller title and tighter insets */ compact?: boolean;
  /** a shorter picture (16:10), for a card that carries more under its face (My Work) */ wide?: boolean; className?: string;
}) {
  return (
    // locked on a phone, or in the grid's small card at any width: the tags, the lock and the title stack in the flow, and the face grows past its ratio when they need it, so the lock
    // never covers either (overflow-clip, not hidden: only then may the content stretch an aspect ratio)
    <div className={`relative ${wide ? "aspect-[16/10]" : "aspect-[5/4]"} ${locked ? `overflow-clip ${compact ? "flex flex-col justify-between" : "max-sm:flex max-sm:flex-col max-sm:justify-between"}` : "overflow-hidden"} ${className ?? ""}`} style={cardGround(cardBg, hue, code)}>
      {/* the picked picture, moving on its own in its template's colour over that colour's gradient; the default draws nothing here */}
      <CardMotion kind={cardBg} />
      {/* a fade at the foot and a lighter one at the head, so white type reads on any of the pictures */}
      <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,3,12,.42) 0%, rgba(5,3,12,0) 24%)" }} />
      {/* the foot fades into the page's own ground (near black at night, near white in the light theme: --face-fade), so the title and
          the price, in the theme's own ink (--face-ink), read clearly on any of the pictures; in the light theme there is no fade, the
          words sit on a frosted white plate instead (globals.css · .face-foot, .face-plate) */}
      <span aria-hidden className="face-foot absolute inset-x-0 bottom-0" />
      {/* the lock is lifted above the middle (its bottom padding) so it never meets the title at the foot, at either size; its dark veil
          stops short of the foot, which keeps the theme's own fade, so the title reads in the light theme as well as at night */}
      {locked && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 text-white pb-[16%]" style={{ background: "linear-gradient(180deg, rgba(6,4,12,.76) 0%, rgba(6,4,12,.76) 52%, rgba(6,4,12,0) 84%)", backdropFilter: "saturate(.3)", WebkitBackdropFilter: "saturate(.3)" }}>
          {!compact && <><span className="max-sm:hidden grid place-items-center w-12 h-12 rounded-full backdrop-blur-md" style={{ background: "rgba(255,255,255,.14)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.35)" }}>
            <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          </span>
          <span className="max-sm:hidden font-display font-[800] tracking-[-0.03em] text-[22px]">{locked}</span>
          {lockedWhy && <span className="max-sm:hidden rounded-full px-3 py-1 text-[12.5px] font-semibold backdrop-blur-md" style={{ background: "rgba(255,255,255,.14)" }}>{lockedWhy}</span>}</>}
        </div>
      )}
      <div className={`absolute inset-x-0 top-0 flex items-start justify-between gap-3 ${compact ? "p-3" : "p-4"} ${locked ? (compact ? "!relative" : "max-sm:relative") : ""}`}>
        <span className="flex items-center gap-2 flex-wrap min-w-0">
          {/* the field in its own colour, darkened halfway so white type holds AA on the lightest hue */}
          <span className={`${CHIP} gap-2 pl-1 pr-3`} style={{ background: `color-mix(in srgb, ${hue.solid} 50%, #0a0614)`, boxShadow: `inset 0 0 0 1px ${hue.solid}` }}>
            <FieldMark id={fieldId} hue={hue} size={22} /><span className={`truncate ${compact ? "max-w-[12ch] max-sm:max-w-[15ch]" : "max-w-[18ch] max-sm:max-w-[15ch]"}`}>{fieldName}</span>
          </span>
          {tag && <span className={`${CHIP} px-3`} style={{ background: "rgba(10,6,20,.48)" }}>{tag}</span>}
        </span>
        {corner}
      </div>
      {/* the small card's lock: one frosted line with the word and the reason, between the tags and the title */}
      {locked && (
        <div className={`relative text-white ${compact ? "px-3" : "px-4 sm:hidden"}`}>
          <span className="flex items-center gap-2 rounded-[14px] px-3 py-2 text-[12.5px] leading-snug font-semibold backdrop-blur-md" style={{ background: "rgba(255,255,255,.14)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.3)" }}>
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            <span className="min-w-0"><b className="font-display font-[800] tracking-[-0.02em]">{locked}</b>{lockedWhy && <> · {lockedWhy}</>}</span>
          </span>
        </div>
      )}
      {/* Money's symbol and unit wear the figure's own colour (2026-11-24), so £24k reads as one figure; --room-ink-3 still inks its "about" line here */}
      <div className={`face-plate absolute inset-x-0 bottom-0 grid gap-2.5 ${compact ? "p-4" : "p-5"} ${locked ? (compact ? "!relative" : "max-sm:relative") : ""}`} style={{ color: "var(--face-ink)", "--room-ink-3": "var(--face-ink)" } as React.CSSProperties}>
        <div className={`font-display font-[800] leading-[1.02] ${compact ? "text-[20px]" : "text-[24px] sm:text-[28px]"} tracking-[-0.035em] [text-wrap:balance] line-clamp-3 [overflow-wrap:anywhere]`}>{title}</div>
        {money}
      </div>
    </div>
  );
}
