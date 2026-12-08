// The field: one board, every company with a place on it, in order, cut into bands at its real gaps after the podium. Only your row
// keeps a ground; the rest are ruled. Each row carries its standing and where that standing has been over 90 days (legacy "The field").
import Link from "next/link";
import { Fragment } from "react";
import { H, Empty, Chip } from "@/ui/proto";
import { DemoMark } from "@/ui/prim";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { bands, type RaceBoard } from "../race-queries";
import { type BoardMeta, listOf } from "./boards";
import { faceInk } from "@/ui/FaceName";
import { Reveal } from "@/ui/motion";

const SHOWN = 30;

export function Field({ r, board }: { r: RaceBoard; board: BoardMeta }) {
  const list = listOf(r, board);
  const weighted = board.list === "weighted";
  const shown = list.slice(0, SHOWN);
  const cut = bands(shown, board.num, board.value);
  return (
    <section className="grid gap-4 min-w-0">
      <H right={board.id === "height" ? <Chip href={weighted ? "/race" : "/race?w=1"} active={weighted} scroll={false}>Discount repeat clients {weighted ? "on" : "off"}</Chip> : undefined}
        sub={board.id === "height" ? "Discounted, the k-th job for the same client counts for 1/k: a wide record outranks a deep one." : undefined}>{board.name}: the field</H>
      {list.length === 0 ? <Empty title="Nobody yet">{board.empty}</Empty> : (
        // once the field is seen each standing's 90-day range grows out and its mark drops onto it, row after row (ui/motion Reveal)
        <Reveal><ol className="grid">
          {shown.map((e, i) => {
            const mine = e.id === r.myId; const ink = faceInk(e.face); const n = e.accepters;
            const band = cut.find((b) => b.from === i); const range = r.range[e.id];
            return (
              <Fragment key={e.id}>
                {band && (
                  <li aria-hidden className="flex gap-2.5 items-baseline px-1 pt-3 pb-1">
                    <span className="text-[13px] font-bold text-ink-2">{band.label}</span>
                    {i === cut[0]?.from && <span className="text-[11.5px] text-ink-3">{band.one ? "a band of one value is that value" : "each band is cut at a real gap"}</span>}
                  </li>
                )}
                <li>
                  <Link href={`/record/${e.handle}`} className="grid items-center gap-3 md:gap-4 px-3 md:px-4 py-3 rounded-[16px] hover:bg-surface grid-cols-[24px_26px_minmax(0,1fr)_auto] md:grid-cols-[28px_26px_minmax(0,1fr)_auto_120px]" style={mine ? { background: board.hue.room } : { boxShadow: "inset 0 -1px 0 var(--color-line-2)", borderRadius: 0 }}>
                    <span className="font-mono text-[13px] font-bold text-ink-3">{i + 1}</span>
                    <IdentitySquare handle={e.handle} size={26} />
                    <span className="grid gap-0.5 min-w-0">
                      <span className="flex items-center gap-1 min-w-0"><span className="text-[13.5px] font-semibold truncate" style={{ color: ink }}>{e.name}</span>{e.demo && <span className="shrink-0"><DemoMark /></span>}</span>{/* the mark is never truncated away with a long name (26 V-28) */}
                      <span className="flex gap-2 items-center text-[11.5px] text-ink-3 flex-wrap">{e.face && <b style={{ color: ink }}>{e.face}</b>}<span>{n} accepted</span>{e.score !== null && <span className="md:hidden">· standing {e.score}</span>}</span>
                    </span>
                    <span className="font-display font-[800] text-[18px] md:text-[20px] tracking-[-0.02em] text-right whitespace-nowrap">{board.value(e)}</span>
                    {/* hidden from this viewer: no standing and no range (P1-2) */}
                    <span className="hidden md:grid gap-1" title={range ? `standing ${e.score}; between ${range.lo} and ${range.hi} over the last 90 days` : undefined}>
                      {e.score !== null && range && <>
                        <span aria-hidden className="relative block h-1.5 rounded-full bg-sunk">
                          <span className="grow-x absolute inset-y-0 rounded-full opacity-40" style={{ left: `${range.lo}%`, width: `${Math.max(2, range.hi - range.lo)}%`, background: board.hue.solid, "--i": Math.min(i, 10) } as React.CSSProperties} />
                          <span className="pop absolute -inset-y-0.5 w-[3px] rounded-full" style={{ left: `calc(${e.score}% - 1.5px)`, background: board.hue.solid, "--i": Math.min(i, 10) + 8 } as React.CSSProperties} />
                        </span>
                        <span className="text-[10.5px] text-ink-3">standing {e.score}{range.hi > range.lo ? `, ${range.lo}–${range.hi}` : ""}</span>
                      </>}
                    </span>
                  </Link>
                </li>
              </Fragment>
            );
          })}
        </ol></Reveal>
      )}
      {list.length > SHOWN && <p className="text-[13px] text-ink-3">and {list.length - SHOWN} more on this board.</p>}
    </section>
  );
}
