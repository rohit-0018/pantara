// The door of The Race: four boards, four quantities. The dark room carries the counts, the four ways in with the figure at the top
// of each, where you stand on all four at once, the join or leave act, and the podium of the board being read.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { optInAction, optOutAction } from "@/app/_actions/race";
import type { RaceBoard } from "../race-queries";
import { BOARDS, type BoardMeta, ordinal } from "./boards";

const RACE = BOARDS[0]!.hue; // the Race's own hue is Height's amber

function Stat({ figure, label }: { figure: string; label: string }) {
  return <div className="grid gap-1 py-4 md:px-5 md:first:pl-0 border-t md:border-t-0 md:border-l md:first:border-l-0 border-oline min-w-0"><span className="font-display font-[800] text-[34px] md:text-[40px] leading-none tracking-[-0.03em]">{figure}</span><span className="text-[12.5px]" style={{ color: "var(--color-oink-2)" }}>{label}</span></div>;
}

export function Hero({ r, board, canAct }: { r: RaceBoard; board: BoardMeta; canAct: { ok: true } | { ok: false; why: string } }) {
  const me = r.me;
  const place = me?.place[board.id] ?? null;
  const top = r.boards[board.id].slice(0, 3);
  const podium = [top[1], top[0], top[2]].filter((x): x is NonNullable<typeof x> => !!x);
  const face = me ? r.boards.height.find((x) => x.id === r.myId)?.face ?? null : null;
  const lead = top[0] ? board.num(top[0]) || 1 : 1;
  return (
    <PRoom tone="dark" lit flush className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-6 md:px-10 py-2.5 flex-wrap" style={{ background: RACE.solid, color: "var(--color-ink)" }}>
        <span className="text-[11.5px] uppercase tracking-[0.18em] font-bold">The Race</span>
        <span className="font-mono text-[11.5px]">read from the record</span>
      </div>
      <div className="px-6 py-8 md:px-10 md:py-10 grid gap-8">
        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] gap-5 items-end">
          <h1 className="font-display font-[800] text-[44px] md:text-[64px] leading-[0.92] tracking-[-0.045em]">Four boards.<br />Four quantities.</h1>
          <div className="grid gap-2 text-[14px] leading-[1.5]" style={{ color: "var(--color-oink-2)" }}>
            <p>Four shapes, not one table with four filters. Only the other party moves you.</p>
            <p>Four boards from confirmed work, for companies that chose to be on them. Only counterparty confirmations move anybody; a company with no confirmed work has no rank.</p>
          </div>
        </div>
        <div className="grid md:grid-cols-3 border-t border-oline">
          <Stat figure={String(r.entrants)} label="companies with a place" />
          <Stat figure={place ? ordinal(place) : "none"} label={`you, on ${board.name.toLowerCase()}`} />
          <Stat figure={String(r.unranked)} label="on the boards, nobody has confirmed their work yet" />
        </div>
        <nav aria-label="The four boards" className="grid">
          {BOARDS.map((b) => { const head = r.boards[b.id][0]; const active = b.id === board.id; return (
            <Link key={b.id} href={b.id === "height" ? "/race" : `/race?b=${b.id}`} aria-current={active ? "page" : undefined} className="flex items-center justify-between gap-3 py-3 px-3 -mx-3 rounded-[14px] border-b border-oline last:border-0 hover:bg-brand-deep2" style={active ? { background: "var(--color-brand-deep2)" } : undefined}>
              <span className="flex items-center gap-3 min-w-0"><span aria-hidden className="w-6 h-6 rounded-[7px] shrink-0" style={{ background: b.hue.room, boxShadow: `inset 0 0 0 6px ${b.hue.solid}` }} /><span className="text-[15px] font-semibold">{b.name}</span></span>
              <span className="text-[13px] text-right" style={{ color: "var(--color-oink-2)" }}>{head ? <><b className="font-display text-[18px]" style={{ color: "var(--color-oink)" }}>{b.value(head)}</b> {b.quantity} at the top</> : "nobody yet"} <span aria-hidden>→</span></span>
            </Link>
          ); })}
        </nav>
        {me && (
          <div className="flex items-center gap-3 flex-wrap text-[13px]">
            {me.optedIn
              ? <><span className="rounded-full px-3 py-1 font-semibold" style={{ background: RACE.room, color: RACE.deep }}>you are on the boards</span>{face && <span className="rounded-full px-3 py-1 font-semibold" style={{ background: "var(--color-brand-deep2)" }}>{face}</span>}<ActForm gate={canAct} action={optOutAction} submit="Leave the boards" tone="quiet"><span /></ActForm></>
              : <><span style={{ color: "var(--color-oink-2)" }}>You are not on the boards. Joining shows your confirmed work here; nothing else is read.</span><ActForm gate={canAct} action={optInAction} submit="Join the boards" tone="brand"><span /></ActForm></>}
          </div>
        )}
        {me?.optedIn && (
          <div className="grid gap-3">
            <Label tone="var(--color-oink-2)">Where you stand on all four</Label>
            {BOARDS.map((b) => { const list = r.boards[b.id]; const p = me.place[b.id]; const at = p && list.length > 1 ? (p - 1) / (list.length - 1) : 0; return (
              <div key={b.id} className="grid items-center gap-3 text-[12.5px]" style={{ gridTemplateColumns: "70px minmax(0,1fr) 52px" }}>
                <span className="font-semibold">{b.name}</span>
                <span className="relative h-5 grid items-center">
                  <span aria-hidden className="h-px w-full" style={{ background: "var(--color-oline)" }} />
                  {p ? <span aria-hidden className="absolute w-3 h-3 rounded-full -translate-x-1/2" style={{ left: `${at * 100}%`, background: b.hue.solid }} /> : null}
                  <span className="absolute left-0 -top-3 text-[10.5px]" style={{ color: "var(--color-oink-2)" }}>{list[0] ? `1st · ${list[0].name}` : ""}</span>
                </span>
                <span className="text-right font-display font-[800] text-[16px]">{p ? ordinal(p) : "none"}</span>
              </div>
            ); })}
            <span className="text-[12px]" style={{ color: "var(--color-oink-2)" }}>Of {r.entrants} {r.entrants === 1 ? "company" : "companies"} with a place. Only the other party moves any of these.</span>
          </div>
        )}
        {podium.length > 0 && (
          <div className="grid gap-3 md:gap-5 items-end mt-2" style={{ gridTemplateColumns: `repeat(${podium.length}, minmax(0,1fr))` }}>
            {podium.map((e) => { const n = top.indexOf(e) + 1; const h = Math.max(36, (board.num(e) / lead) * 170); return (
              <Link key={e.id} href={`/record/${e.handle}`} className="grid gap-2 justify-items-center content-end text-center min-w-0 hover:opacity-95">
                <span className="text-[13px] font-semibold break-words">{e.name}</span>
                <span className={n === 1 ? "font-display font-[800] text-[28px] md:text-[40px] leading-none" : "font-display font-[800] text-[22px] md:text-[30px] leading-none"}>{board.value(e)}</span>
                <span className="w-full rounded-t-[20px] grid justify-items-center pt-3" style={{ height: h, background: n === 1 ? board.hue.solid : "var(--color-brand-deep2)" }}>
                  <span className="font-display font-[800] text-[18px]" style={{ color: n === 1 ? "var(--color-ink)" : "var(--color-oink-2)" }}>{ordinal(n)}</span>
                </span>
                <span className="text-[11.5px]" style={{ color: "var(--color-oink-2)" }}>{r.accepters[e.id] ?? 0} {(r.accepters[e.id] ?? 0) === 1 ? "company" : "companies"} confirmed their work</span>
              </Link>
            ); })}
          </div>
        )}
      </div>
    </PRoom>
  );
}
