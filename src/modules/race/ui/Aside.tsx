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
          <ul className="grid grid-cols-2 gap-2">
            {BOARDS.map((b) => { const p = me.place[b.id]; return (
              <li key={b.id}><Link href={b.id === "height" ? "/race" : `/race?b=${b.id}`} scroll={false} className="rounded-[14px] bg-surface text-ink px-3 py-2.5 grid hover:bg-paper">
                <span className="font-display font-[800] text-[22px] leading-none">{p ? ordinal(p) : "none"}</span>
                <span className="text-[12px] text-ink-2">{b.name}</span>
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
