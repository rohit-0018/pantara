// The Societies list's side column (2026-12-07; the owner, of the page cut down to its cards: "what happened to the other data in this
// page"): the figures at a glance (the reader's own, then Pantara's), the open jobs inside each society they are in, and what happened
// lately in those societies. The data the page carried before (pantara1's societies: the counts, "Where the work went", "The trail"), as
// quiet side cards beside the cards. One colour throughout (Kirill 2026-11-28: "don't use the multiple colour scheme").
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import type { societyDirectory, DirectoryRoom, TrailRow } from "../society-queries";
import { Faced } from "@/ui/FaceName";
import { Reveal } from "@/ui/motion";
import { joinRule } from "./JoinBox";
import { CHIP, COUNT, SIDE, SIDE_H, initials } from "./type";
import "./societies.css";

type Figures = Awaited<ReturnType<typeof societyDirectory>>["figures"];

/** The counts: the reader's own as three cells, then every society's on Pantara as rows. */
export function Glance({ f, member }: { f: Figures; /** the reader acts for a company: its own figures show */ member: boolean }) {
  const mine = [{ n: f.mine, label: "You are in" }, { n: f.canEnter, label: "Can join now" }, { n: f.inYourRooms, label: f.inYourRooms === 1 ? "Open job" : "Open jobs" }];
  const all = [{ n: f.rooms, label: "Societies on Pantara" }, { n: f.memberships, label: "Memberships" }, { n: f.behindDoor, label: "Jobs inside societies" }];
  return (
    <section aria-labelledby="glance-h" className={SIDE}>
      <h2 id="glance-h" className={SIDE_H}>At a glance</h2>
      {member && (
        <ul className="grid grid-cols-3 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {mine.map((x) => (
            <li key={x.label} className="bg-surface grid gap-1 px-3 py-3 min-w-0">
              <b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums text-ink">{x.n}</b>
              <span className="text-[12px] leading-tight text-ink-2">{x.label}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="grid gap-2 text-[13.5px]">
        {all.map((x) => <div key={x.label} className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">{x.label}</dt><dd className="font-semibold text-ink tabular-nums">{x.n.toLocaleString("en-GB")}</dd></div>)}
      </dl>
    </section>
  );
}

/** The open jobs inside each society the reader is in, the busiest first, each with a bar as long as its share of the busiest. A society
 *  they are not in shows no figure (SPEC §Societies · 11, U5), so only their own are listed. */
export function OpenJobs({ rooms, total }: { rooms: DirectoryRoom[]; total: number }) {
  const mine = rooms.filter((r) => r.member).sort((a, z) => (z.openWork ?? 0) - (a.openWork ?? 0));
  if (mine.length === 0) return null;
  const most = Math.max(1, ...mine.map((r) => r.openWork ?? 0));
  return (
    <section id="behind" aria-labelledby="behind-h" className={`${SIDE} scroll-mt-20`}>
      <h2 id="behind-h" className={SIDE_H}>Open jobs in your societies <span className={COUNT}>{total}</span></h2>
      <ul className="grid -mx-2">
        {mine.map((r) => (
          <li key={r.id}>
            <Link href={`/societies/${r.slug}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[12px] px-2 py-2 hover:bg-sunk min-w-0">
              <span aria-hidden className="grid place-items-center size-8 rounded-[10px] bg-brand-soft text-brand-ink text-[11.5px] font-bold">{initials(r.name)}</span>
              <span className="grid gap-1.5 min-w-0">
                <span className="text-[14px] font-semibold text-ink truncate">{r.name}</span>
                <Reveal as="span" aria-hidden className="h-1 rounded-full bg-sunk overflow-hidden"><span className="grow-x block h-full rounded-full bg-brand" style={{ width: `${Math.round(((r.openWork ?? 0) / most) * 100)}%` }} /></Reveal>
              </span>
              <b className="text-[14px] font-[800] text-ink tabular-nums">{r.openWork ?? 0}</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The kind of a line, as its chip says it. */
const TAG: Record<string, string> = { created: "Started", admitted: "Joined", left: "Left", role_changed: "Admins", door_changed: "To join", transferred: "New owner" };

function Line({ r }: { r: TrailRow }) {
  const room = <Link href={`/societies/${r.room.slug}`} className="font-semibold text-ink hover:underline">{r.room.name}</Link>;
  const who = r.company ? <Link href={`/record/${r.company.handle}`} className="font-semibold text-ink hover:underline"><Faced face={r.company.face}>{r.company.name}</Faced></Link> : <span className="font-semibold text-ink">A company</span>;
  switch (r.kind) {
    case "created": return <>{room} was started</>;
    case "admitted": return <>{who} joined {room}</>;
    case "left": return r.removed ? <>{who} was removed from {room}</> : <>{who} left {room}</>;
    case "role_changed": return r.admin ? <>{who} is now an admin of {room}</> : <>{who} is no longer an admin of {room}</>;
    case "door_changed": return <>{room} changed who can join{r.door ? <>: {joinRule(r.door, null).short}</> : null}</>;
    case "transferred": return <>{room} is now run by {who}</>;
    default: return <>{room} changed</>;
  }
}

/** What happened lately in the reader's own societies, newest first: who joined, who left and what changed (roomTrail). A removal is
 *  said, never its reason. */
export function Activity({ rows, tz }: { rows: TrailRow[]; tz: Fmt | string }) {
  return (
    <section aria-labelledby="trail-h" className={SIDE}>
      <h2 id="trail-h" className={SIDE_H}>Recent activity</h2>
      {rows.length === 0 ? <p className="text-[13.5px] text-ink-2">Nothing yet.</p> : (
        <ol className="grid gap-3.5">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-1.5 min-w-0">
              <span className="flex items-center justify-between gap-2">
                <span className={`${CHIP} !h-6 !text-[11.5px] ${r.kind === "left" && r.removed ? "bg-disputed-room text-disputed-deep" : r.kind === "admitted" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{r.kind === "left" && r.removed ? "Removed" : TAG[r.kind] ?? "Changed"}</span>
                <span className="text-[12px] text-ink-3 whitespace-nowrap">{fmtDate(r.at, tz)}</span>
              </span>
              <span className="text-[13.5px] leading-[1.4] text-ink-2 [overflow-wrap:anywhere]"><Line r={r} /></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
