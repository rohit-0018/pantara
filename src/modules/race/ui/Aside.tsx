// Beside the field: the faces a record earns, who has no position, what no board reads, and your standing (legacy race aside).
import { Label, Dial } from "@/ui/proto";
import type { RaceBoard } from "../race-queries";
import { FACE_TONE } from "./boards";

const NOT_READ = ["logins", "posts", "follows", "replies", "messages", "likes", "days present", "your plan", "what you pay Pantara"];

export function Aside({ r }: { r: RaceBoard }) {
  return (
    <aside className="grid gap-4 content-start">
      <div className="rounded-[20px] bg-surface p-5 grid gap-3">
        <Label>Earned faces</Label>
        {r.faces.map((f) => (
          <div key={f.name} className="grid items-center gap-3" style={{ gridTemplateColumns: "28px minmax(0,1fr) auto" }}>
            <span aria-hidden className="w-7 h-7 rounded-[9px]" style={{ background: FACE_TONE[f.name]?.ink }} />
            <span className="grid"><b className="text-[13.5px]" style={{ color: FACE_TONE[f.name]?.deep }}>{f.name}</b><span className="text-[11.5px] text-ink-3">at {f.at} confirmed</span></span>
            <span className="grid justify-items-end"><b className="font-display text-[18px]">{f.wearing}</b><span className="text-[11.5px] text-ink-3">wear{f.wearing === 1 ? "s" : ""} it</span></span>
          </div>
        ))}
        <p className="text-[12px] text-ink-2">Badges are earned at 75 (Cornerstone), 125 (Keystone) and 200 (Pillar) confirmed jobs.</p>
      </div>
      <div className="rounded-[20px] bg-surface p-5 grid gap-2">
        <Label>No position without a record</Label>
        <div className="flex items-baseline gap-2"><b className="font-display text-[30px] leading-none">{r.unranked}</b><span className="text-[13px] text-ink-2">on the boards with no rank at all</span></div>
        <p className="text-[12.5px] text-ink-2">Zero confirmed deliveries. Not ranked last: not ranked.</p>
      </div>
      <div className="rounded-[20px] bg-sunk p-5 grid gap-2">
        <Label>What no board reads</Label>
        <p className="text-[13px] text-ink-2 flex gap-x-2 gap-y-1 flex-wrap">{NOT_READ.map((w) => <s key={w}>{w}</s>)}</p>
        <p className="text-[12.5px] text-ink-2">A board ranks only on things the ranked company cannot produce alone.</p>
      </div>
      {r.me && (
        <div className="rounded-[20px] p-5 grid gap-2 justify-items-center text-center" style={{ background: "var(--color-d-tk-room)", color: "var(--color-d-tk-deep)" }}>
          <Label tone="var(--color-d-tk-deep)">Your standing, not your place</Label>
          <Dial value={r.me.score} max={100} size={120} hue="var(--color-d-tk)" />
          <p className="text-[12.5px]">Your score, 0 to 100, read from the record. It breaks ties on every board.</p>
        </div>
      )}
    </aside>
  );
}
