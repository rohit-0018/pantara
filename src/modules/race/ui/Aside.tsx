// Beside the field: where you stand on all four at once, your standing, the faces a record earns, and what no board reads (legacy race aside).
import Link from "next/link";
import { Label, Dial } from "@/ui/proto";
import type { RaceBoard } from "../race-queries";
import { BOARDS, FACE_TONE, ordinal } from "./boards";

const NOT_READ = ["logins", "posts", "follows", "replies", "messages", "likes", "days present", "your plan", "what you pay Pantara"];

export function Aside({ r }: { r: RaceBoard }) {
  const me = r.me;
  return (
    <div className="grid gap-4 content-start">
      {me?.optedIn && (
        <div className="rounded-[20px] p-5 grid gap-3" style={{ background: "var(--color-d-tk-room)", color: "var(--color-d-tk-deep)" }}>
          <Label tone="var(--color-d-tk-deep)">Where you stand on all four</Label>
          <ul className="grid gap-3">
            {BOARDS.map((b) => { const p = me.place[b.id]; const n = r.boards[b.id].length; const at = p && n > 1 ? ((p - 1) / (n - 1)) * 100 : 0; return (
              <li key={b.id}><Link href={b.id === "height" ? "/race" : `/race?b=${b.id}`} scroll={false} className="grid gap-1.5 rounded-[14px] bg-surface text-ink px-3.5 py-3 hover:bg-paper"
                aria-label={`${b.name}: ${p ? `${ordinal(p)} of ${n}` : "no place yet"}`}>
                <span className="flex items-baseline justify-between gap-2"><span className="text-[13px] font-semibold">{b.name}</span><span className="font-display font-[800] text-[18px] leading-none">{p ? ordinal(p) : <span className="text-[13px] font-semibold text-ink-3">no place</span>}</span></span>
                {/* the board as a track, first on the left; your dot where you stand (pantara1 race) */}
                <span aria-hidden className="relative h-3 grid items-center">
                  <span className="h-[3px] rounded-full bg-line" />
                  {p && <span className="absolute top-0 size-3 rounded-full -translate-x-1/2 ring-2 ring-surface" style={{ left: `${at}%`, background: b.hue.solid }} />}
                </span>
                <span aria-hidden className="flex justify-between text-[11px] text-ink-3"><span>1st</span><span>{n > 1 ? ordinal(n) : ""}</span></span>
              </Link></li>
            ); })}
          </ul>
          <div className="flex items-center gap-4">
            <div className="shrink-0"><Dial value={me.score} max={100} size={84} hue="var(--color-d-tk)" /></div>
            <p className="text-[12.5px]">Your standing, 0 to 100, read from the record. It breaks ties on every board.</p>
          </div>
        </div>
      )}
      <div className="rounded-[20px] bg-surface p-5 grid gap-3">
        <Label>Earned faces</Label>
        {r.faces.map((f) => (
          <div key={f.name} className="grid items-center gap-3" style={{ gridTemplateColumns: "24px minmax(0,1fr) auto" }}>
            <span aria-hidden className="w-6 h-6 rounded-[8px]" style={{ background: FACE_TONE[f.name]?.ink }} />
            <span className="text-[13.5px]"><b style={{ color: FACE_TONE[f.name]?.deep }}>{f.name}</b> <span className="text-ink-2">at {f.at} confirmed</span></span>
            <span className="text-[12.5px] text-ink-2"><b className="font-display text-[16px] text-ink">{f.wearing}</b> wear{f.wearing === 1 ? "s" : ""} it</span>
          </div>
        ))}
      </div>
      <div className="rounded-[20px] bg-sunk p-5 grid gap-2">
        <Label>What no board reads</Label>
        <p className="text-[13px] text-ink-2 flex gap-x-2 gap-y-1 flex-wrap">{NOT_READ.map((w) => <s key={w}>{w}</s>)}</p>
        <p className="text-[12.5px] text-ink-2">A board ranks only what the ranked company cannot produce alone. With no confirmed work, a company is not ranked last: it is not ranked.</p>
      </div>
    </div>
  );
}
