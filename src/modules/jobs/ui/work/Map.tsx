// The map at the top of My Work (client call 2026-11-26, 31:19 to 31:59: "a data display like we had before, a map, interactive, where
// the data lies ... users don't know what's happening"): every job on the side you are reading, laid out by where it stands, left to right
// as a job travels: to start (or offered to you), in progress, delivered, frozen when anything is, to pay, done. Each lane says how many,
// shows its first few jobs as mini bricks that open the job (client 2026-11-30), and its head narrows the board below to that state (the page's own state
// filter, a real address; pressed again it lets go). Over the lanes, one bar split by state says at a glance where the work sits (user
// 2026-11-27: "I want the cards to look better"): lanes are neutral and only as tall as what they hold, cards are flat surfaces with the
// field's colour as a thin edge, and what they say comes as chips: Your move, the clock (red when late), Paid or Ticked with a drawn tick.
// Read from workList, the same rows and sentences every My Work card reads; only the side and the lane are worked out here.
import Link from "next/link";
import { Money, stateHue } from "@/ui/proto";
import { fmtDate } from "@/core/when";
import type { WorkRow } from "../../queries";
import type { Side } from "../../work-queries";
import { workHref, type WorkParams } from "./href";
import { LaneCount } from "./SideLink";
import { Reveal } from "@/ui/motion";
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

type MapRow = Pick<WorkRow, "id" | "code" | "title" | "state" | "price" | "currency" | "deadline" | "company_id" | "mine" | "offered" | "move" | "fundWait" | "poster_name" | "holder_name" | "hue_solid" | "hue_deep" | "field_name" | "posted_at" | "accepted_at" | "delivered_at">;
type Tz = Parameters<typeof fmtDate>[1];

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

/** The card's time, always said (the client, 2026-12-03: "basic data should be very clearly shown, time is missing"): a running job's due
 *  date and how long is left; otherwise the last thing that happened to it, with its date. */
function when(r: MapRow, now: number, tz: Tz): { label: string; value: string; over: boolean } {
  const c = clock(r, now);
  if (c && r.deadline) return { label: "Due", value: `${fmtDate(r.deadline, tz)} · ${c.say}`, over: c.over };
  if (r.delivered_at && ["delivered", "disputed", "confirmed", "paid"].includes(r.state)) return { label: "Delivered", value: fmtDate(r.delivered_at, tz), over: false };
  if (r.accepted_at && r.state !== "open") return { label: "Taken", value: fmtDate(r.accepted_at, tz), over: false };
  return { label: "Posted", value: fmtDate(r.posted_at, tz), over: false };
}

const CLOCK = <svg aria-hidden width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
const TICK = <svg aria-hidden width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="wm-tick"><path pathLength={1} d="M5 12.5l4.5 4.5L19 7" /></svg>;
const CHIP = "inline-flex items-center gap-[3px] h-[18px] px-1.5 rounded-full whitespace-nowrap";
/** A card's transition name while the side switches: its code, kept to what a name may hold. */
const vtName = (code: string) => `wm-card-${code.replace(/[^A-Za-z0-9-]/g, "")}`;

/** A job in its lane as the mini brick (client 2026-11-30: "use the mini brick view", projects' map node, projects/ui/brick MiniBrick): a
 *  white brick with its field's rule down the left (green once done), its field and price on top, its title, then its facts as bold-led
 *  lines that slide in one after another (2026-12-03: "basic data very clearly shown, time is missing", "bold bullet points animated"):
 *  who it is for or by, and its time; then the chips: Your move, Paid or Both ticked with a drawn tick. */
function MapCard({ r, side, now, k, tz }: { r: MapRow; side: Side; now: number; k: number; tz: Tz }) {
  const who = side === "held" ? r.poster_name : r.holder_name ?? "Nobody yet";
  const ready = !!r.move && !r.fundWait; // the page's own rule for a move it pushes (work-queries ready)
  const t = when(r, now, tz);
  const done = r.state === "confirmed" || r.state === "paid";
  return (
    // its own transition name while the side switches (./SideLink, work-motion.css .side-vt), so it slides out or rises in on its own
    <li className="wm-cardli arrive grid min-w-0" style={{ "--delay": `${160 + k * 50}ms`, "--vt": vtName(r.code) } as React.CSSProperties}>
      <Link href={`/jobs/${r.code}`} data-job-card={r.code} className="wm-card relative grid overflow-hidden rounded-[14px] min-w-0"
        style={{ "--wm-f": r.hue_solid, background: done ? "color-mix(in srgb, var(--color-verified) 9%, var(--color-surface))" : "var(--color-surface)" } as React.CSSProperties}>
        <span aria-hidden className="absolute inset-y-0 left-0 w-[4px]" style={{ background: done ? "var(--color-verified)" : r.hue_solid }} />
        <span className="grid gap-1.5 pl-[15px] pr-3 pt-2.5 pb-2.5 min-w-0">
          <span className="flex items-baseline gap-2 min-w-0">
            <span className="hue-ink text-[11.5px] font-semibold truncate min-w-0" style={{ "--hue-ink": r.hue_deep } as React.CSSProperties}>{r.field_name}</span>
            <Money minor={r.price} currency={r.currency} size={13.5} weight={800} className="ml-auto shrink-0 font-display" />
          </span>
          <span className="text-[14px] font-semibold leading-[1.25] tracking-[-0.01em] text-ink line-clamp-2 break-words">{r.title}</span>
          <ul className="wm-facts grid gap-[3px] text-[11.5px] leading-[15px] min-w-0" style={{ "--d": `${260 + k * 50}ms` } as React.CSSProperties}>
            <li className="flex gap-1.5 min-w-0" style={{ "--fi": 0 } as React.CSSProperties}><b className="font-bold text-ink shrink-0">{side === "held" ? "For" : "By"}</b><span className="text-ink-2 truncate min-w-0">{who}</span></li>
            <li className="flex gap-1.5 min-w-0" style={{ "--fi": 1 } as React.CSSProperties}><b className="font-bold text-ink shrink-0 inline-flex items-center gap-1">{CLOCK}{t.label}</b><span className={`truncate min-w-0 ${t.over ? "font-semibold text-disputed-deep" : "text-ink-2"}`}>{t.value}</span></li>
          </ul>
          {(ready || done) && (
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold">
              {ready && <span className={`${CHIP} bg-brand text-[#1b1420]`}>Your move</span>}
              {done && <span data-done="true" className={`${CHIP} bg-verified-room text-verified-deep`} style={{ "--done-delay": `${420 + k * 60}ms` } as React.CSSProperties}>{TICK}{r.state === "paid" ? "Paid" : "Both ticked"}</span>}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

const CHEVRON = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="wm-arrow shrink-0 text-ink-3"><path d="m9 6 6 6-6 6" /></svg>;

export function WorkMap({ rows, companyId, side, sp, now, more = false, tz }: {
  rows: MapRow[]; companyId: string; side: Side; /** the page's params: a lane's head keeps every filter but the state, and the side */ sp: WorkParams; now: number;
  /** the reader's zone and date format, for the cards' dates */ tz?: Tz;
  /** the read stopped short of every job (workList pages at 500) */ more?: boolean;
}) {
  const { lanes, ended, total } = mapOf(rows, companyId, side);
  if (total === 0 && ended === 0) return null;
  const keep: WorkParams = { ...sp, side, band: undefined };
  const held = lanes.filter((x) => x.rows.length > 0);
  return (
    // it plays as the page opens (client 2026-11-30: "animations here"): the bar sweeps in left to right and a light runs along it once, each
    // lane's count counts up as its lane rises in, the arrows between lanes nudge in turn the way a job travels; a lane under the pointer
    // lifts its own part of the bar (work-motion.css)
    <section aria-labelledby="wm-title" className="wm-map grid gap-3 rounded-[22px] bg-surface border border-line p-3 md:p-4 min-w-0">
      <div className="flex items-baseline justify-between gap-x-4 gap-y-1 flex-wrap px-1">
        <h2 id="wm-title" className="font-display font-[800] text-[18px] tracking-[-0.03em]">Where your work stands</h2>
        <span className="text-[13px] text-ink-2">
          <b className="font-semibold text-ink tabular-nums"><LaneCount n={total} ms={800} />{more ? "+" : ""}</b> {total === 1 ? "job" : "jobs"}
          {ended > 0 && <> · <Link href={workHref(keep, { state: undefined, band: "rest" })} scroll={false} className="underline underline-offset-2 hover:text-ink">{ended} ended</Link></>}
        </span>
      </div>
      {/* where the work sits, at a glance: one bar split by state in the lanes' own colours, each part as wide as its share */}
      {held.length > 0 && (
        // the bar sweeps in from the left once the map is seen (ui/motion Reveal, .clip-x over work-motion's mount sweep), not behind the split
        <Reveal className="px-1"><div key={side} role="img" aria-label={held.map((x) => `${x.lane.label(side)} ${x.rows.length}`).join(", ")} className="wm-bar clip-x split-bar relative h-2.5 gap-[3px]" style={{ "--sum": total } as React.CSSProperties}>
          {/* each part widens, stands taller and says its lane under the pointer, and when its lane is (globals .split-seg, work-motion.css) */}
          {held.map((x) => <span key={x.lane.id} data-lane={x.lane.id} data-tip={`${x.lane.label(side)} · ${x.rows.length}`} className="wm-seg split-seg first:rounded-l-full last:rounded-r-full" style={{ "--g": x.rows.length, "--seg": stateHue(x.lane.state).solid } as React.CSSProperties} />)}
        </div></Reveal>
      )}
      {/* the deal (./SideLink, work-motion.css): as the side switches each card lands in its turn, lane after lane from the side chosen and
          down each lane, its delay written here for its own transition name (only the cards drawn, the first four a lane; no quotes, which
          React would escape in a style's text) */}
      <style>{lanes.flatMap(({ rows: rs }, i) => rs.slice(0, LANE_SHOWN).map((r, k) => `html[data-side-to=right]::view-transition-new(${vtName(r.code)}){animation-delay:${160 + i * 70 + k * 55}ms}html[data-side-to=left]::view-transition-new(${vtName(r.code)}){animation-delay:${160 + (lanes.length - 1 - i) * 70 + k * 55}ms}`)).join("")}</style>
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
                <span key={side} aria-hidden className="grow-x block h-[3px] w-8 rounded-full" style={{ background: hue.solid, "--delay": `${120 + i * 60}ms` } as React.CSSProperties} />
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums text-ink"><LaneCount n={n} ms={800 + i * 80} /></span>
                {i < lanes.length - 1 && CHEVRON}
              </span>
            </>
          );
          const cls = "wm-head flex items-end justify-between gap-2 rounded-[12px] px-2 pt-1.5 pb-2 min-w-0";
          return (
            <li key={lane.id} data-lane={lane.id} data-on={on} className="wm-lane arrive grid content-start gap-2 rounded-[18px] p-1.5 min-w-0 snap-start" style={{ "--wm-s": hue.solid, "--delay": `${80 + i * 60}ms`, "--rise": "18px", "--i": i } as React.CSSProperties}>
              {filters
                ? <Link href={workHref(keep, { state: on ? undefined : lane.state })} scroll={false} aria-current={on ? "true" : undefined} aria-label={`${label}, ${n} ${n === 1 ? "job" : "jobs"}`} title={on ? "Show every state below" : "Show only these below"} className={cls}>{head}</Link>
                : <div className={cls} aria-label={`${label}, ${n} ${n === 1 ? "job" : "jobs"}`}>{head}</div>}
              {n === 0 ? <p className="px-2 pb-1.5 text-[12.5px] text-ink-3">None</p> : (
                <ol className="grid gap-1.5">
                  {rs.slice(0, LANE_SHOWN).map((r, k) => <MapCard key={r.id} r={r} side={side} now={now} k={i + k} tz={tz} />)}
                </ol>
              )}
              {/* the rest open in the lane itself (user 2026-12-01: "clicking 1 more doesn't expand and show the things"), each card rising in
                  as it shows; no script, and the head above still narrows the board below to the lane */}
              {n > LANE_SHOWN && (
                <details className="wm-more group/more grid">
                  <summary className="justify-self-start inline-flex items-center gap-1 px-2 pb-1 text-[12.5px] font-semibold text-ink-2 underline underline-offset-2 hover:text-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="group-open/more:hidden">{n - LANE_SHOWN} more</span><span className="hidden group-open/more:inline">Show fewer</span>
                    <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="rotate-90 group-open/more:-rotate-90 motion-safe:transition-transform"><path d="m9 6 6 6-6 6" /></svg>
                  </summary>
                  <ol className="grid gap-1.5 pt-1.5">
                    {rs.slice(LANE_SHOWN).map((r, k) => <MapCard key={r.id} r={r} side={side} now={now} k={k} tz={tz} />)}
                  </ol>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
