// The field: one board, every company with a place on it, in order. Only your row keeps a ground; the rest are ruled (legacy "The field").
import Link from "next/link";
import { H, Empty } from "@/ui/proto";
import { DemoMark } from "@/ui/prim";
import type { RaceBoard } from "../race-queries";
import { type BoardMeta, FACE_TONE, initials } from "./boards";

const SHOWN = 30;

export function Field({ r, board }: { r: RaceBoard; board: BoardMeta }) {
  const list = r.boards[board.id];
  return (
    <section className="grid gap-4 min-w-0">
      <H>{board.name}: the full board</H>
      {list.length === 0 ? <Empty title="Nobody yet">Nobody on the boards has anything on {board.name} yet.</Empty> : (
        <ol className="grid">
          {list.slice(0, SHOWN).map((e, i) => { const mine = e.id === r.myId; const face = e.face ? FACE_TONE[e.face] : null; const n = r.accepters[e.id] ?? 0; return (
            <li key={e.id}>
              <Link href={`/record/${e.handle}`} className="grid items-center gap-3 md:gap-4 px-3 md:px-4 py-3 rounded-[16px] hover:bg-surface" style={{ gridTemplateColumns: "28px 30px minmax(0,1fr) auto", ...(mine ? { background: board.hue.room } : { boxShadow: "inset 0 -1px 0 var(--color-line-2)", borderRadius: 0 }) }}>
                <span className="font-mono text-[13px] font-bold text-ink-3">{i + 1}</span>
                <span aria-hidden className="w-[30px] h-[30px] rounded-[9px] grid place-items-center font-mono font-bold text-[12px]" style={{ background: board.hue.room, color: board.hue.deep }}>{initials(e.name)}</span>
                <span className="grid gap-0.5 min-w-0">
                  <span className="flex items-center gap-1 min-w-0"><span className="text-[13.5px] font-semibold truncate" style={{ color: face?.deep }}>{e.name}</span>{e.demo && <span className="shrink-0"><DemoMark /></span>}</span>{/* the mark is never truncated away with a long name (26 V-28) */}
                  <span className="flex gap-2 items-center text-[11.5px] text-ink-3 flex-wrap">{e.face && <b style={{ color: face?.deep }}>{e.face}</b>}<span>{n} {n === 1 ? "company" : "companies"} confirmed</span>{e.score !== null && <span className="hidden md:inline">· standing {e.score}</span>/* hidden from this viewer: no standing (P1-2) */}</span>
                </span>
                <span className="font-display font-[800] text-[18px] md:text-[20px] tracking-[-0.02em] text-right whitespace-nowrap">{board.value(e)}</span>
              </Link>
            </li>
          ); })}
        </ol>
      )}
      {list.length > SHOWN && <p className="text-[13px] text-ink-3">and {list.length - SHOWN} more on this board.</p>}
      <p className="text-[12.5px] text-ink-3">Ties go to the higher standing you can see.</p>
    </section>
  );
}
