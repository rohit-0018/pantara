// The picture face of a job's post on the Market feed (hamilton/uiexperiment): the card's chosen picture (or its field's colours) with
// the field at the top, the title large over a dark fade at the foot, and the money under it. Drawn the same in the feed and in the
// Post a job preview, so what a poster picks is what the market sees. The ink over the picture is white whatever the theme around it.
import { FieldMark, type Hue } from "@/ui/proto";
import { fieldIcon } from "@/ui/field-icons";
import { cardGround } from "../card-bg";

export function PostFace({ cardBg, hue, fieldId, fieldName, title, money, corner, foot, className }: {
  cardBg: number | string | null | undefined; hue: Hue; fieldId: string; fieldName: string; title: React.ReactNode;
  /** the price, drawn large under the title */ money?: React.ReactNode;
  /** top right: the state, or how long is left */ corner?: React.ReactNode;
  /** under the money: the clock bar */ foot?: React.ReactNode; className?: string;
}) {
  return (
    <div className={`relative aspect-[5/4] overflow-hidden ${className ?? ""}`} style={cardGround(cardBg, hue)}>
      {/* no picture: the field's own drawing, large and faint across its colours, so the face still reads as a made thing */}
      {!cardBg && fieldIcon(fieldId) && <svg aria-hidden viewBox="0 0 24 24" className="absolute -right-[8%] top-[6%] w-[62%] text-white opacity-[0.13]">{fieldIcon(fieldId)}</svg>}
      {/* a fade at the foot and a lighter one at the head, so white type reads on any of the five pictures */}
      <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,3,12,.45) 0%, rgba(5,3,12,0) 26%, rgba(5,3,12,0) 42%, rgba(5,3,12,.86) 100%)" }} />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
        {/* the field in its own colour, darkened halfway so white type holds AA on the lightest hue */}
        <span className="inline-flex items-center gap-2 rounded-full pl-1 pr-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md" style={{ background: `color-mix(in srgb, ${hue.solid} 50%, #0a0614)`, boxShadow: `inset 0 0 0 1px ${hue.solid}` }}>
          <FieldMark id={fieldId} hue={hue} size={22} /><span className="truncate max-w-[18ch]">{fieldName}</span>
        </span>
        {corner}
      </div>
      {/* --room-ink-3 is what Money draws its symbol and unit in: white here, so £24k reads as one figure over the picture */}
      <div className="absolute inset-x-0 bottom-0 grid gap-2.5 p-5 text-white" style={{ "--room-ink-3": "#fff" } as React.CSSProperties}>
        <div className="font-display font-[800] text-[24px] sm:text-[28px] leading-[1.02] tracking-[-0.035em] [text-wrap:balance] line-clamp-3 [overflow-wrap:anywhere]">{title}</div>
        {money}
        {foot}
      </div>
    </div>
  );
}
