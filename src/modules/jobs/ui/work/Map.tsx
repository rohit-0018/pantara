// The map at the top of My Work (client call 2026-11-26, 31:19 to 31:59: "a data display like we had before, a map, interactive, where
// the data lies ... users don't know what's happening"): every job on the side you are reading, laid out by where it stands, left to right
// as a job travels: to start (or offered to you), in progress, delivered, frozen when anything is, to pay, done. Each lane says how many,
// shows its first few jobs as small cards that open the job, and its head narrows the board below to that state (the page's own state
// filter, a real address; pressed again it lets go). Over the lanes, one bar split by state says at a glance where the work sits (user
// 2026-11-27: "I want the cards to look better"): lanes are neutral and only as tall as what they hold, cards are flat surfaces with the
// field's colour as a thin edge, and what they say comes as chips: Your move, the clock (red when late), Paid or Ticked with a drawn tick.
// Read from workList, the same rows and sentences every My Work card reads; only the side and the lane are worked out here.
import Link from "next/link";
import { Money, stateHue } from "@/ui/proto";
import type { WorkRow } from "../../queries";
import type { Side } from "../../work-queries";
import { workHref, type WorkParams } from "./href";
import "./work-motion.css";

export type LaneId = "start" | "progress" | "delivered" | "frozen" | "topay" | "done";
type Lane = { id: LaneId; state: string; label: (s: Side) => string; /** drawn only while it holds a job */ optional?: boolean };

/** The lanes in the order a job travels; each is one job state, so its head can narrow the board to that state. */
export const LANES: Lane[] = [
  { id: "start", state: "open", label: (s) => (s === "held" ? "Offered to you" : "To start") },
  { id: "progress", state: "accepted", label: () => "In progress" },
  { id: "delivered", state: "delivered", label: () => "Delivered" },
  { id: "frozen", state: "disputed", label: () => "Frozen", optional: true },
  { id: "topay", state: "confirmed", label: (s) => (s === "held" ? "To be paid" : "To pay") },
  { id: "done", state: "paid", label: () => "Done" },
];
/** How many cards a lane draws before "N more". */
export const LANE_SHOWN = 4;
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);
const RUNNING = new Set(["open", "accepted", "delivered"]);
const DAY = 86_400_000;

type MapRow = Pick<WorkRow, "id" | "code" | "title" | "state" | "price" | "currency" | "deadline" | "company_id" | "mine" | "offered" | "move" | "fundWait" | "poster_name" | "holder_name" | "hue_solid">;

/** The side a row sits on, as workSql says it: yours to do (held, or a hand-on offered to you), or posted by you and waited on (issued). */
export function sideOf(r: Pick<WorkRow, "mine" | "offered" | "company_id">, companyId: string): Side | null {
  if (r.mine || r.offered) return "held";
  return r.company_id === companyId ? "issued" : null;
}

/** The lane a row stands in; a hand-on offered to you is yours to start, whatever state the job is in for its holder. */
export function laneOf(r: Pick<WorkRow, "state" | "offered">): LaneId | null {
  if (r.offered) return "start";
  return LANES.find((l) => l.state === r.state)?.id ?? null;
}

/** The side's rows laid out by lane, every lane present (an optional one only when it holds a job), and how many ended. */
export function mapOf<R extends MapRow>(rows: R[], companyId: string, side: Side) {
  const mine = rows.filter((r) => sideOf(r, companyId) === side);
  const lanes = LANES.map((lane) => ({ lane, rows: mine.filter((r) => laneOf(r) === lane.id) })).filter((x) => !x.lane.optional || x.rows.length > 0);
  return { lanes, ended: mine.filter((r) => ENDED.has(r.state) && !r.offered).length, total: lanes.reduce((t, x) => t + x.rows.length, 0) };
}

/** Days to the deadline the way the cards say it: 3d left, 2d over, due today. */
function clock(r: MapRow, now: number): { say: string; over: boolean } | null {
  if (!r.deadline || !RUNNING.has(r.state)) return null;
  const ms = new Date(r.deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY);
  return d === 0 ? { say: "Due today", over: false } : { say: `${Math.abs(d)}d ${d > 0 ? "left" : "over"}`, over: d < 0 };
}

const CLOCK = <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
const TICK = <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="wm-tick"><path pathLength={1} d="M5 12.5l4.5 4.5L19 7" /></svg>;
const CHIP = "inline-flex items-center gap-1 h-6 px-2.5 rounded-full";

function MapCard({ r, side, now, k }: { r: MapRow; side: Side; now: number; k: number }) {
  const who = side === "held" ? r.poster_name : r.holder_name ?? "Nobody yet";
  const ready = !!r.move && !r.fundWait; // the page's own rule for a move it pushes (work-queries ready)
  const c = clock(r, now);
  const done = r.state === "confirmed" || r.state === "paid";
  return (
    <li className="arrive grid min-w-0" style={{ "--delay": `${160 + k * 50}ms` } as React.CSSProperties}>
      <Link href={`/jobs/${r.code}`} data-job-card={r.code} className="wm-card grid gap-2 rounded-[14px] bg-surface pl-4 pr-3 py-3 min-w-0" style={{ "--wm-f": r.hue_solid } as React.CSSProperties}>
        <span className="text-[13.5px] font-semibold leading-[1.3] text-ink line-clamp-2 min-w-0">{r.title}</span>
        <span className="flex items-baseline justify-between gap-2 min-w-0 text-[12px]">
          <span className="truncate text-ink-2">{who}</span>
          <Money minor={r.price} currency={r.currency} size={13} weight={800} className="shrink-0" />
        </span>
        {(ready || c || done) && (
          <span className="flex items-center gap-1.5 flex-wrap text-[11.5px] font-semibold">
            {ready && <span className={`${CHIP} bg-brand text-[#1b1420]`}>Your move</span>}
            {c && <span className={`${CHIP} ${c.over ? "bg-disputed-room text-disputed-deep" : "bg-sunk text-ink-2"}`}>{CLOCK}{c.say}</span>}
            {done && <span data-done="true" className={`${CHIP} bg-verified-room text-verified-deep`} style={{ "--done-delay": `${420 + k * 60}ms` } as React.CSSProperties}>{TICK}{r.state === "paid" ? "Paid" : "Both ticked"}</span>}
          </span>
        )}
      </Link>
    </li>
  );
}

const CHEVRON = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="wm-arrow shrink-0 text-ink-3"><path d="m9 6 6 6-6 6" /></svg>;

export function WorkMap({ rows, companyId, side, sp, now, more = false }: {
  rows: MapRow[]; companyId: string; side: Side; /** the page's params: a lane's head keeps every filter but the state, and the side */ sp: WorkParams; now: number;
  /** the read stopped short of every job (workList pages at 500) */ more?: boolean;
}) {
  const { lanes, ended, total } = mapOf(rows, companyId, side);
  if (total === 0 && ended === 0) return null;
  const keep: WorkParams = { ...sp, side, band: undefined };
  const held = lanes.filter((x) => x.rows.length > 0);
  return (
    <section aria-labelledby="wm-title" className="grid gap-3 rounded-[22px] bg-surface border border-line p-3 md:p-4 min-w-0">
      <div className="flex items-baseline justify-between gap-x-4 gap-y-1 flex-wrap px-1">
        <h2 id="wm-title" className="font-display font-[800] text-[18px] tracking-[-0.03em]">Where your work stands</h2>
        <span className="text-[13px] text-ink-2">
          <b className="font-semibold text-ink tabular-nums">{total}{more ? "+" : ""}</b> {total === 1 ? "job" : "jobs"}
          {ended > 0 && <> · <Link href={workHref(keep, { state: undefined, band: "rest" })} scroll={false} className="underline underline-offset-2 hover:text-ink">{ended} ended</Link></>}
        </span>
      </div>
      {/* where the work sits, at a glance: one bar split by state in the lanes' own colours, each part as wide as its share */}
      {held.length > 0 && (
        <div role="img" aria-label={held.map((x) => `${x.lane.label(side)} ${x.rows.length}`).join(", ")} className="flex h-2.5 gap-[3px] px-1">
          {held.map((x, i) => <span key={x.lane.id} title={`${x.lane.label(side)}: ${x.rows.length}`} className="grow-x h-full first:rounded-l-full last:rounded-r-full" style={{ flexGrow: x.rows.length, flexBasis: 0, background: stateHue(x.lane.state).solid, "--delay": `${100 + i * 60}ms` } as React.CSSProperties} />)}
        </div>
      )}
      {/* the lanes side by side, each as tall as what it holds; narrower than they fit, they scroll sideways and snap a lane at a time */}
      <ol className="grid grid-flow-col auto-cols-[minmax(200px,80%)] sm:auto-cols-[minmax(200px,1fr)] items-start gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1">
        {lanes.map(({ lane, rows: rs }, i) => {
          const hue = stateHue(lane.state);
          const on = sp.state === lane.state;
          // a hand-on offered to you is not one job state, so that lane narrows nothing; every other head is the state filter
          const filters = !(side === "held" && lane.id === "start");
          const label = lane.label(side);
          const n = rs.length;
          const head = (
            <>
              <span className="grid gap-1.5 min-w-0">
                <span className="text-[13px] font-semibold leading-4 text-ink truncate">{label}</span>
                <span aria-hidden className="grow-x block h-[3px] w-8 rounded-full" style={{ background: hue.solid, "--delay": `${120 + i * 60}ms` } as React.CSSProperties} />
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums text-ink">{n}</span>
                {i < lanes.length - 1 && CHEVRON}
              </span>
            </>
          );
          const cls = "wm-head flex items-end justify-between gap-2 rounded-[12px] px-2 pt-1.5 pb-2 min-w-0";
          return (
            <li key={lane.id} data-lane={lane.id} data-on={on} className="wm-lane arrive grid content-start gap-2 rounded-[18px] p-1.5 min-w-0 snap-start" style={{ "--wm-s": hue.solid, "--delay": `${80 + i * 60}ms` } as React.CSSProperties}>
              {filters
                ? <Link href={workHref(keep, { state: on ? undefined : lane.state })} scroll={false} aria-current={on ? "true" : undefined} aria-label={`${label}, ${n} ${n === 1 ? "job" : "jobs"}`} title={on ? "Show every state below" : "Show only these below"} className={cls}>{head}</Link>
                : <div className={cls} aria-label={`${label}, ${n} ${n === 1 ? "job" : "jobs"}`}>{head}</div>}
              {n === 0 ? <p className="px-2 pb-1.5 text-[12.5px] text-ink-3">None</p> : (
                <ol className="grid gap-1.5">
                  {rs.slice(0, LANE_SHOWN).map((r, k) => <MapCard key={r.id} r={r} side={side} now={now} k={i + k} />)}
                </ol>
              )}
              {n > LANE_SHOWN && (filters
                ? <Link href={workHref(keep, { state: lane.state })} scroll={false} className="justify-self-start px-2 pb-1 text-[12.5px] font-semibold text-ink-2 underline underline-offset-2 hover:text-ink">{n - LANE_SHOWN} more</Link>
                : <span className="px-2 pb-1 text-[12.5px] font-semibold text-ink-2">{n - LANE_SHOWN} more below</span>)}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
