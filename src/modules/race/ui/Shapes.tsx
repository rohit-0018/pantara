// Each board in its own shape (legacy race "Shape 2–4"): breadth a grid of company × field, flow a river, chain a ladder of projects.
// Drawn on the Race's dark room, so names write in their face's lit ink. Once a board is seen (ui/motion Reveal) its bars grow from the left
// and its rungs land in turn, once; nothing else moves: the rows are read, not watched.
import Link from "next/link";
import { Reveal } from "@/ui/motion";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Faced } from "@/ui/FaceName";
import { DemoMark } from "@/ui/prim";
import { inkOn } from "@/ui/proto";
import type { RaceBoard, RaceRow } from "../race-queries";
import { type BoardMeta, pastEnd } from "./boards";

export const PAST_BASE = 12;

function Name({ e }: { e: RaceRow }) {
  return (
    <Link href={`/record/${e.handle}`} className="inline-flex items-center gap-2 min-w-0 hover:underline">
      <IdentitySquare handle={e.handle} size={20} />
      <span className="text-[13px] font-semibold truncate min-w-0" style={{ color: "var(--color-oink)" }}><Faced face={e.face} onDark>{e.name}</Faced></span>
      {e.demo && <span className="shrink-0"><DemoMark /></span>}{/* a demonstration company says so on every board, as on the Field (review W3-close) */}
    </Link>
  );
}

/** The bottom edge of a board that holds more: the total in words on the left, the next rung on the right; an address asking for a rung
 *  this board does not offer is answered by name (legacy PastEnd). */
export function PastEnd({ total, more, href }: { total: number; more: string | undefined; href: string }) {
  if (!total) return null;
  const p = pastEnd(more, PAST_BASE, total);
  const shown = Math.min(p.cap, total);
  const join = href.includes("?") ? "&" : "?";
  return (
    <div className="grid gap-2">
      {p.refused && <p role="status" className="text-[13px] rounded-[14px] px-3.5 py-2.5" style={{ background: "var(--color-brand-deep2)", color: "var(--color-oink)" }}>There is no step &ldquo;{p.refused}&rdquo; on this board. It opens {PAST_BASE} at a time ({p.rungs.join(", ")}); you are reading the first {PAST_BASE}.</p>}
      <div className="flex items-baseline justify-between gap-3 flex-wrap pt-3 text-[13px]" style={{ boxShadow: "inset 0 1px 0 var(--color-brand-deep2)" }}>
        <span style={{ color: "var(--color-oink-2)" }}>{total === 1 ? "One company on this board." : shown >= total ? `All ${total} on this board.` : `${shown} of ${total} on this board.`}</span>
        {p.next !== null && shown < total && <Link href={`${href}${join}more=${p.next}`} scroll={false} className="font-semibold underline" style={{ color: "var(--color-oink)" }}>Show {Math.min(p.next, total)} →</Link>}
      </div>
    </div>
  );
}

/** Breadth: who has confirmed work in which field, every field a column; a cell holds how many confirmed jobs it counts. Scrolls in its own box. */
export function BreadthGrid({ r, rows }: { r: RaceBoard; rows: RaceRow[] }) {
  return (
    <div role="region" aria-label="Breadth: companies by field" tabIndex={0} className="overflow-x-auto max-w-full rounded-[14px] focus-visible:outline-2">
      <table className="border-separate" style={{ borderSpacing: 5 }}>
        <caption className="sr-only">Each company on Breadth against every field; a number is how many of its confirmed jobs are in that field.</caption>
        <thead><tr>
          <th scope="col" className="sr-only">Company</th>
          {r.fields.map((f) => <th key={f.id} scope="col" className="font-mono text-[10px] font-bold w-[30px] text-center" style={{ color: "var(--color-oink-3)" }}><abbr title={f.name} className="no-underline">{f.id}</abbr></th>)}
        </tr></thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <th scope="row" className="text-left font-normal w-[180px] max-w-[180px] pr-2"><Name e={e} /></th>
              {r.fields.map((f) => { const n = e.fields[f.id] ?? 0; return (
                <td key={f.id} title={`${e.name} · ${f.name}: ${n ? `${n} confirmed` : "none"}`} className="h-[26px] w-[30px] rounded-[6px] text-center font-mono text-[11px] font-bold"
                  style={n ? { background: f.hue_solid, color: inkOn(f.hue_solid) } : { background: "var(--color-brand-deep2)", color: "var(--color-oink-3)" }}>
                  {n ? n : <span className="sr-only">none</span>}
                </td>
              ); })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Flow: a river, one bar a company, as long as its share of the leader's; the figure beside each bar is the bar's text. */
export function River({ rows, board }: { rows: RaceRow[]; board: BoardMeta }) {
  const lead = rows[0] ? board.num(rows[0]) || 1 : 1;
  return (
    <Reveal><ol aria-label={`${board.name}, ${board.quantity}, highest first`} className="grid gap-2.5">
      {rows.map((e, i) => (
        <li key={e.id} className="grid items-center gap-3 grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] md:grid-cols-[200px_minmax(0,1fr)_110px]">
          <Name e={e} />
          <span aria-hidden className="h-[22px] rounded-full overflow-hidden block" style={{ background: "var(--color-brand-deep2)" }}>
            <span className="grow-x block h-full rounded-full" style={{ width: `${Math.max(2, (board.num(e) / lead) * 100)}%`, background: board.hue.solid, "--i": Math.min(i, 10) } as React.CSSProperties} />
          </span>
          <span className="text-right font-display font-[800] text-[15px] md:text-[17px] whitespace-nowrap" style={{ color: "var(--color-oink)" }}>{board.value(e)}</span>
        </li>
      ))}
    </ol></Reveal>
  );
}

/** Chain: a ladder, one rung a project the company carried a confirmed job inside; filled where the project finished, hollow while it runs. */
export function Ladder({ rows, board }: { rows: RaceRow[]; board: BoardMeta }) {
  return (
    <Reveal><ol aria-label={`${board.name}, ${board.quantity}, most first`} className="grid gap-2.5">
      {rows.map((e, k) => (
        <li key={e.id} className="grid items-center gap-3 grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] md:grid-cols-[200px_minmax(0,1fr)_100px]">
          <Name e={e} />
          <span className="flex gap-1.5 items-center flex-wrap">
            {e.projects.map((x, i) => (
              <span key={i} aria-hidden title={`A project: ${x.mine} of its ${x.total} steps by them, ${x.closed ? "finished" : "still running"}`} className="pop w-[26px] h-3 rounded-[3px]"
                style={{ ...(x.closed ? { background: board.hue.solid } : { outline: "1.5px solid var(--color-oink-3)", outlineOffset: -1 }) as React.CSSProperties, "--i": Math.min(k, 8) + Math.min(i, 6) } as React.CSSProperties} />
            ))}
            <span className="sr-only">{e.landed} finished of {e.carried} carried</span>
          </span>
          <span className="grid justify-items-end">
            <span className="font-display font-[800] text-[17px] leading-none" style={{ color: "var(--color-oink)" }}>{e.landed}</span>
            <span className="text-[10.5px]" style={{ color: "var(--color-oink-3)" }}>of {e.carried} carried</span>
          </span>
        </li>
      ))}
    </ol></Reveal>
  );
}
