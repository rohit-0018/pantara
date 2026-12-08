// Beside the field: where you stand on all four at once, your standing, the faces a record earns, and what no board reads (legacy race aside).
import Link from "next/link";
import { Label } from "@/ui/proto";
import { ScoreCard } from "@/ui/ScoreCard";
import { Reveal } from "@/ui/motion";
import type { RaceBoard } from "../race-queries";
import { type BoardMeta, ordinal, listOf, placeOn } from "./boards";
import { FACE_TONE } from "@/ui/FaceName";
import { IdentitySquare } from "@/ui/IdentitySquare";

const NOT_READ = ["logins", "posts", "follows", "replies", "messages", "likes", "days present", "your plan", "what you pay Pantara"];

export function Aside({ r, boards }: { r: RaceBoard; boards: BoardMeta[] }) {
  const me = r.me;
  const place = Object.fromEntries(boards.map((b) => [b.id, placeOn(r, b)]));
  return (
    <div className="grid gap-4 content-start">
      {me?.optedIn && (
        <div className="rounded-[20px] p-5 grid gap-3" style={{ background: "var(--color-d-tk-room)", color: "var(--color-d-tk-deep)" }}>
          <Label tone="var(--color-d-tk-deep)">Where you stand on all four</Label>
          {/* four empty tracks say nothing four times: unranked everywhere is one sentence */}
          {boards.every((b) => !place[b.id]) ? <p className="text-[13.5px] rounded-[14px] bg-surface text-ink px-3.5 py-3">You hold no place on any board yet. A place starts with the first job of yours a counterparty confirms.</p> : <ul className="grid gap-3">
            {boards.map((b) => { const p = place[b.id]; const n = listOf(r, b).length; const at = p && n > 1 ? ((p - 1) / (n - 1)) * 100 : 0; return (
              <li key={b.id}><Link href={b.href} scroll={false} className="grid gap-1.5 rounded-[14px] bg-surface text-ink px-3.5 py-3 hover:bg-paper"
                aria-label={`${b.name}: ${p ? `${ordinal(p)} of ${n}` : "no place yet"}`}>
                <span className="flex items-baseline justify-between gap-2"><span className="text-[13px] font-semibold">{b.name}</span><span className="font-display font-[800] text-[22px] leading-none">{p ? ordinal(p) : <span className="text-[13px] font-semibold text-ink-3">no place</span>}</span></span>
                {/* the board as a track, first on the left; your dot where you stand (pantara1 race): the track draws out, then the dot lands */}
                <Reveal as="span" aria-hidden className="relative h-3 grid items-center">
                  <span className="grow-x h-[3px] rounded-full bg-line" />
                  {p && <span className="absolute top-0 -translate-x-1/2" style={{ left: `${at}%` }}><span className="pop block size-3 rounded-full ring-2 ring-surface" style={{ background: b.hue.solid, "--i": 6 } as React.CSSProperties} /></span>}
                </Reveal>
                <span aria-hidden className="flex justify-between text-[11px] text-ink-3"><span>1st</span><span>{n > 1 ? ordinal(n) : ""}</span></span>
              </Link></li>
            ); })}
          </ul>}
          <div className="flex items-center gap-4">
            <div className="shrink-0"><ScoreCard value={me.score} max={100} size="sm" /></div>
            <p className="text-[13px] font-semibold">Your standing</p>
          </div>
        </div>
      )}
      {/* flat tints with their colour's rule on top, no wash and no shadow (Kirill's review 2026-11-22: no decorative gradients) */}
      <div className="rounded-[20px] p-5 grid gap-3" style={{ background: "color-mix(in srgb, var(--color-d-tk) 8%, var(--color-surface))", boxShadow: "inset 0 4px 0 var(--color-d-tk)" }}>
        <Label tone="var(--color-d-tk-deep)">Earned faces</Label>
        {r.faces.map((f) => (
          <div key={f.name} className="grid items-center gap-3 py-1" style={{ gridTemplateColumns: "30px minmax(0,1fr) auto" }}>
            {/* only the mark dims for a face nobody wears: an opacity on the row took its text under 4.5:1 (W3 close QA, axe) */}
            <span aria-hidden className="w-[30px] h-[30px] rounded-[10px]" style={{ background: FACE_TONE[f.name]?.ink, opacity: f.wearing ? 1 : 0.55 }} />
            <span className="grid gap-0.5"><b className="text-[13.5px]" style={{ color: FACE_TONE[f.name]?.write }}>{f.name}</b><span className="text-[11.5px] text-ink-3">at {f.at} confirmed</span></span>
            <span className="grid justify-items-end gap-0.5"><b className="font-display font-[800] text-[20px] leading-none" style={{ color: f.wearing ? FACE_TONE[f.name]?.ink : "var(--color-ink-3)" }}>{f.wearing}</b><span className="text-[11.5px] text-ink-2">{f.wearing === 1 ? "wears it" : "wear it"}{f.past > f.wearing && ` · ${f.past} past it`}</span></span>
          </div>
        ))}
        <p className="text-[12.5px] text-ink-3">A face changes the ink on a name everywhere it appears.</p>
      </div>
      <div className="rounded-[20px] p-5 grid gap-3" style={{ background: "color-mix(in srgb, var(--color-brand) 8%, var(--color-surface))", boxShadow: "inset 0 4px 0 var(--color-brand)" }}>
        <Label tone="var(--color-brand-ink)">No position without a record</Label>
        <div className="flex items-baseline gap-2.5"><b className="font-display font-[800] text-[52px] tracking-[-0.04em] leading-none">{r.unranked}</b><span className="text-[13px] text-ink-3">{r.unranked === 1 ? "company holds no rank at all" : "companies hold no rank at all"}</span></div>
        <p className="text-[13px] text-ink-2">Opted in, with no confirmed work yet. Not ranked last: not ranked.</p>
        {r.unrankedNamed.length > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            {r.unrankedNamed.map((c) => <Link key={c.handle} href={`/record/${c.handle}`} aria-label={c.name} title={c.name}><IdentitySquare handle={c.handle} size={26} /></Link>)}
            {r.unranked > r.unrankedNamed.length && <span className="text-[12px] text-ink-3 self-center">and {r.unranked - r.unrankedNamed.length} more</span>}
          </div>
        )}
      </div>
      <div className="rounded-[20px] bg-sunk p-5 grid gap-2" style={{ boxShadow: "inset 0 4px 0 var(--color-d-le)" }}>
        <Label tone="var(--color-d-le-deep)">What no board reads</Label>
        <p className="text-[13px] text-ink-2 flex gap-x-2 gap-y-1 flex-wrap">{NOT_READ.map((w) => <s key={w}>{w}</s>)}</p>
        <p className="text-[12.5px] text-ink-2">A board ranks only what the ranked company cannot produce alone.</p>
      </div>
    </div>
  );
}
