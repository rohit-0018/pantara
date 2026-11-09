// The door of The Race: which board you are reading (chips), the one big figure (your place on it, or what leads it), Height's podium
// or the board's own shape, and joining or leaving as the one act. Counts that would repeat the field below are said once, in a line.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { optInAction, optOutAction } from "@/app/_actions/race";
import type { RaceBoard } from "../race-queries";
import { type BoardMeta, ordinal, listOf, placeOn, pastEnd } from "./boards";
import { Faced } from "@/ui/FaceName";
import { BreadthGrid, River, Ladder, PastEnd, PAST_BASE } from "./Shapes";
import { Podium } from "./Podium";
import "./depth.css";

const RACE = { solid: "var(--color-d-tk)", room: "var(--color-d-tk-room)", deep: "var(--color-d-tk-deep)" }; // the Race's own hue is Height's amber

/** The reason a control is not drawn, in the dark room's own ink (WhyNot's grey does not read on it). */
const Why = ({ why }: { why: string }) => <p className="text-[13px]" style={{ color: "var(--color-oink-2)" }}>{why}</p>;

export function Hero({ r, board, boards, more, canAct }: { r: RaceBoard; board: BoardMeta; boards: BoardMeta[]; more: string | undefined; canAct: { ok: true } | { ok: false; why: string } }) {
  const me = r.me;
  const place = me?.optedIn ? placeOn(r, board) : null;
  const list = listOf(r, board);
  const open = list.slice(0, pastEnd(more, PAST_BASE, list.length).cap);
  const top = list.slice(0, 3);
  const mine = place ? list[place - 1] ?? null : null;
  return (
    <PRoom tone="dark" lit className="grid gap-7 overflow-hidden">
      <span aria-hidden className="race-drift pointer-events-none absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full -z-10 opacity-30" style={{ background: `radial-gradient(closest-side, ${RACE.solid}, transparent)` }} />
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2"><span aria-hidden className="w-6 h-6 rounded-[7px]" style={{ background: RACE.solid }} /><Label tone="var(--color-oink)" className="tracking-[0.18em]">The Race</Label></div>
        {me && (me.optedIn
          ? <span className="flex items-center gap-2 flex-wrap text-[13px]"><span className="rounded-full px-3 py-1 font-semibold" style={{ background: RACE.room, color: RACE.deep }}>You are on the boards</span>{canAct.ok ? <ActForm action={optOutAction} submit="Leave the boards" tone="quiet" className="[&>div]:mt-0"><span /></ActForm> : <Why why={canAct.why} />}</span>
          : null)}
      </div>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] items-end">
        <div className="grid gap-3">
          <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Four boards, from confirmed work</h1>
          <p className="text-[14.5px] max-w-[56ch]" style={{ color: "var(--color-oink-2)" }}>Only the other side&apos;s tick moves anybody. {r.entrants} {r.entrants === 1 ? "company has" : "companies have"} a place{r.unranked ? `; ${r.unranked} more opted in with no confirmed work, so no rank` : ""}.</p>
          <nav aria-label="The four boards" className="flex gap-1.5 flex-wrap mt-1">
            {boards.map((b) => { const on = b.id === board.id; const lead = listOf(r, b)[0]; return (
              <Link key={b.id} href={b.href} scroll={false} aria-current={on ? "page" : undefined}
                className="race-tab inline-flex items-center gap-2 min-h-9 px-4 py-1.5 rounded-full text-[13.5px] font-semibold"
                style={{ ...(on ? { background: b.hue.room, color: b.hue.deep } : { background: "var(--color-brand-deep2)", color: "var(--color-oink)" }), "--tab": b.hue.solid } as React.CSSProperties}>
                <span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: b.hue.solid }} />{b.name}
                {/* the leader's figure, so the four answer at a glance (legacy Doorway ways) */}
                <span className="sr-only">, {lead ? `${b.quantity} at the top:` : "nobody yet"}</span><span className="font-display font-[800]" aria-hidden={!lead}>{lead ? b.value(lead) : "—"}</span>
              </Link>
            ); })}
          </nav>
          {board.id === "flow" && r.currencies.length > 1 && (
            <nav aria-label="Flow, one currency at a time" className="flex gap-1.5 flex-wrap text-[12.5px]">
              {r.currencies.map((c) => { const on = board.list === `flow:${c}`; return (
                <Link key={c} href={c === r.currencies[0] ? "/race?b=flow" : `/race?b=flow&cur=${c}`} scroll={false} aria-current={on ? "page" : undefined} className="race-tab inline-flex items-center min-h-8 px-3 rounded-full font-semibold font-mono"
                  style={{ ...(on ? { background: board.hue.room, color: board.hue.deep } : { background: "var(--color-brand-deep2)", color: "var(--color-oink)" }), "--tab": board.hue.solid } as React.CSSProperties}>{c}</Link>
              ); })}
            </nav>
          )}
        </div>
        <div className="grid gap-1 md:justify-items-end md:text-right">
          {place && mine ? (
            <>
              <span className="race-figure font-display font-[800] text-[64px] md:text-[96px] leading-[0.85] tracking-[-0.05em] whitespace-nowrap">{ordinal(place)}</span>
              <span className="text-[14px]">your place on {board.name.toLowerCase()}, of {list.length}</span>
            </>
          ) : top[0] ? (
            <>
              <span className="race-figure font-display font-[800] text-[64px] md:text-[96px] leading-[0.85] tracking-[-0.05em] whitespace-nowrap">{board.value(top[0])}</span>
              <span className="text-[14px]">{board.num(top[0]) === 1 && board.one ? board.one : board.quantity} at the top, by <Faced face={top[0].face} onDark>{top[0].name}</Faced></span>
            </>
          ) : <span className="text-[14px] max-w-[40ch]" style={{ color: "var(--color-oink-2)" }}>{board.empty}</span>}
        </div>
      </div>
      <p className="race-gloss text-[13.5px] -mt-2 rounded-r-[12px] py-2 px-3" style={{ color: "var(--color-oink-2)", "--tab": board.hue.solid } as React.CSSProperties}><b className="text-oink">{board.name}:</b> {board.gloss}</p>
      {me && !me.optedIn && (
        <div className="flex items-center gap-3 flex-wrap rounded-[20px] px-5 py-4" style={{ background: "var(--color-brand-deep2)" }}>
          <span className="text-[14px] min-w-0 basis-full sm:basis-0 sm:flex-1">You are not on the boards. Joining shows your confirmed work here; nothing else is read.</span>
          {canAct.ok ? <ActForm action={optInAction} submit="Join the boards" tone="brand" className="[&>div]:mt-0"><span /></ActForm> : <Why why={canAct.why} />}
        </div>
      )}
      {board.id === "height" && top.length > 0 && <Podium top={top} board={board} />}
      {board.id !== "height" && open.length > 0 && (
        <div className="grid gap-4 min-w-0">
          {board.id === "breadth" ? <BreadthGrid r={r} rows={open} /> : board.id === "flow" ? <River rows={open} board={board} /> : <Ladder rows={open} board={board} />}
          <PastEnd total={list.length} more={more} href={board.href} />
        </div>
      )}
    </PRoom>
  );
}
