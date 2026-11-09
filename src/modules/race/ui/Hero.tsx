// The door of The Race: which board you are reading (chips), the one big figure (your place on it, or what leads it), Height's podium
// or the board's own shape, and joining or leaving as the one act. Counts that would repeat the field below are said once, in a line.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { optInAction, optOutAction } from "@/app/_actions/race";
import { DemoMark } from "@/ui/prim";
import type { RaceBoard } from "../race-queries";
import { type BoardMeta, ordinal, listOf, placeOn, pastEnd } from "./boards";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Faced } from "@/ui/FaceName";
import { BreadthGrid, River, Ladder, PastEnd, PAST_BASE } from "./Shapes";
import { Tilt } from "@/ui/fx/Tilt";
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
  const podium = [top[1], top[0], top[2]].filter((x): x is NonNullable<typeof x> => !!x);
  const lead = top[0] ? board.num(top[0]) || 1 : 1;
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
                className="inline-flex items-center gap-2 min-h-9 px-4 py-1.5 rounded-full text-[13.5px] font-semibold"
                style={on ? { background: b.hue.room, color: b.hue.deep } : { background: "var(--color-brand-deep2)", color: "var(--color-oink)" }}>
                <span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: b.hue.solid }} />{b.name}
                {/* the leader's figure, so the four answer at a glance (legacy Doorway ways) */}
                <span className="sr-only">, {lead ? `${b.quantity} at the top:` : "nobody yet"}</span><span className="font-display font-[800]" aria-hidden={!lead}>{lead ? b.value(lead) : "—"}</span>
              </Link>
            ); })}
          </nav>
          {board.id === "flow" && r.currencies.length > 1 && (
            <nav aria-label="Flow, one currency at a time" className="flex gap-1.5 flex-wrap text-[12.5px]">
              {r.currencies.map((c) => { const on = board.list === `flow:${c}`; return (
                <Link key={c} href={c === r.currencies[0] ? "/race?b=flow" : `/race?b=flow&cur=${c}`} scroll={false} aria-current={on ? "page" : undefined} className="inline-flex items-center min-h-8 px-3 rounded-full font-semibold font-mono"
                  style={on ? { background: board.hue.room, color: board.hue.deep } : { background: "var(--color-brand-deep2)", color: "var(--color-oink)" }}>{c}</Link>
              ); })}
            </nav>
          )}
        </div>
        <div className="grid gap-1 md:justify-items-end md:text-right">
          {place && mine ? (
            <>
              <span className="font-display font-[800] text-[64px] md:text-[96px] leading-[0.85] tracking-[-0.05em]">{ordinal(place)}</span>
              <span className="text-[14px]">your place on {board.name.toLowerCase()}, of {list.length}</span>
            </>
          ) : top[0] ? (
            <>
              <span className="font-display font-[800] text-[64px] md:text-[96px] leading-[0.85] tracking-[-0.05em]">{board.value(top[0])}</span>
              <span className="text-[14px]">{board.num(top[0]) === 1 && board.one ? board.one : board.quantity} at the top, by <Faced face={top[0].face} onDark>{top[0].name}</Faced></span>
            </>
          ) : <span className="text-[14px] max-w-[40ch]" style={{ color: "var(--color-oink-2)" }}>{board.empty}</span>}
        </div>
      </div>
      <p className="text-[13.5px] -mt-2" style={{ color: "var(--color-oink-2)" }}><b className="text-oink">{board.name}:</b> {board.gloss}</p>
      {me && !me.optedIn && (
        <div className="flex items-center gap-3 flex-wrap rounded-[20px] px-5 py-4" style={{ background: "var(--color-brand-deep2)" }}>
          <span className="text-[14px] min-w-0 basis-full sm:basis-0 sm:flex-1">You are not on the boards. Joining shows your confirmed work here; nothing else is read.</span>
          {canAct.ok ? <ActForm action={optInAction} submit="Join the boards" tone="brand" className="[&>div]:mt-0"><span /></ActForm> : <Why why={canAct.why} />}
        </div>
      )}
      {board.id === "height" && podium.length > 0 && (
        <div className="race-podium grid gap-3 md:gap-5 items-end" style={{ gridTemplateColumns: `repeat(${podium.length}, minmax(0,1fr))` }}>
          {podium.map((e) => { const n = top.indexOf(e) + 1; const h = Math.max(36, (board.num(e) / lead) * 150); return (
            <Tilt key={e.id} max={8} className="min-w-0 flex flex-col justify-end"><Link href={`/record/${e.handle}`} className="grid gap-2 justify-items-center content-end text-center min-w-0 hover:opacity-95">
              <span className="rounded-[10px] bg-surface p-1"><IdentitySquare handle={e.handle} size={n === 1 ? 38 : 30} /></span>
              <span className="text-[13px] font-semibold break-words"><Faced face={e.face} onDark>{e.name}</Faced>{e.demo && <> <DemoMark /></>}</span>
              <span className={n === 1 ? "font-display font-[800] text-[26px] md:text-[36px] leading-none" : "font-display font-[800] text-[20px] md:text-[28px] leading-none"}>{board.value(e)}</span>
              <span className="race-bar w-full rounded-t-[20px] grid justify-items-center pt-3" style={{ height: h, background: n === 1 ? board.hue.solid : "var(--color-brand-deep2)" }}>
                <span className="font-display font-[800] text-[18px]" style={{ color: n === 1 ? "var(--color-ink)" : "var(--color-oink-2)" }}>{ordinal(n)}</span>
              </span>
              <span className="text-[11.5px]" style={{ color: "var(--color-oink-3)" }}>{e.accepters} accepted their work</span>
            </Link></Tilt>
          ); })}
        </div>
      )}
      {board.id !== "height" && open.length > 0 && (
        <div className="grid gap-4 min-w-0">
          {board.id === "breadth" ? <BreadthGrid r={r} rows={open} /> : board.id === "flow" ? <River rows={open} board={board} /> : <Ladder rows={open} board={board} />}
          <PastEnd total={list.length} more={more} href={board.href} />
        </div>
      )}
    </PRoom>
  );
}
