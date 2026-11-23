// Height's top three on the Champions' Stage: metal steps in proportion to the board's figure, the cup over first, medals over second and third.
import Link from "next/link";
import { DemoMark } from "@/ui/prim";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Faced } from "@/ui/FaceName";
import { TiltCard } from "@/ui/TiltCard";
import type { RaceRow } from "../race-queries";
import { type BoardMeta, ordinal } from "./boards";
import { Cup, Medal } from "./Trophy";
import "./stage.css";

const TALL = 176;
const LEAST = { 1: 140, 2: 116, 3: 104 } as const; // a short step must still hold its ordinal and line
const ENTER = { 3: 0, 2: 140, 1: 300 } as const; // third rises first, the winner last
const FIGURE = { 1: "#f6dd8a", 2: "#eef1f5", 3: "#f3c49b" } as const;
/** The words on the metal: the metal is the same in both themes, so its ink is too (the night's --color-ink is white, and vanished on it). */
const ON_METAL = "#1b1420";

export function Podium({ top, board }: { top: RaceRow[]; board: BoardMeta }) {
  const podium = [top[1], top[0], top[2]].filter((x): x is NonNullable<typeof x> => !!x);
  const lead = top[0] ? board.num(top[0]) || 1 : 1;
  return (
    // no spotlight beams over the stage (Kirill's review 2026-11-22: no decorative gradients); the floor is a flat band
    <div className="race-stage">
      <span aria-hidden className="race-floor" />
      <div className="race-podium grid gap-2.5 md:gap-5 items-end" style={{ gridTemplateColumns: `repeat(${podium.length}, minmax(0,1fr))` }}>
        {podium.map((e) => {
          const n = (top.indexOf(e) + 1) as 1 | 2 | 3;
          const h = Math.max(LEAST[n], (board.num(e) / lead) * TALL);
          return (
            // the house tilt: the outer box never moves under the pointer, only the entrant inside leans (the hover rule, 2026-10-29)
            <div key={e.id} className="min-w-0">
              <TiltCard max={4}>
                <Link href={`/record/${e.handle}`} data-place={n} className="race-entrant grid justify-items-center content-end text-center min-w-0" style={{ "--h": `${h}px`, "--d": `${ENTER[n]}ms` } as React.CSSProperties}>
                  <span className="race-head grid gap-2 justify-items-center pb-3 min-w-0 max-w-full">
                    {n === 1 ? <Cup /> : <Medal place={n} />}
                    <span className="rounded-[10px] bg-surface p-1"><IdentitySquare handle={e.handle} size={n === 1 ? 38 : 30} /></span>
                    <span className="text-[13px] font-semibold break-words text-oink"><Faced face={e.face} onDark>{e.name}</Faced>{e.demo && <span className="race-demo"> <DemoMark /></span>}</span>
                    <span className={`font-display font-[800] leading-none whitespace-nowrap ${n === 1 ? "text-[26px] md:text-[38px]" : "text-[20px] md:text-[28px]"}`} style={{ color: FIGURE[n] }}>{board.value(e)}</span>
                  </span>
                  <span className="race-step w-full grid content-start justify-items-center gap-1 px-2.5 pt-4 pb-3 rounded-t-[16px]" style={{ color: ON_METAL }}>
                    <span className="font-display font-[800] text-[22px] md:text-[30px] leading-none">{ordinal(n)}</span>
                    <span className="text-[11px] md:text-[12px] font-semibold leading-tight">{e.accepters} accepted their work</span>
                  </span>
                </Link>
              </TiltCard>
            </div>
          );
        })}
      </div>
    </div>
  );
}
