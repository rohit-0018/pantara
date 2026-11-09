// A room in the directory, in the prototype's card: a band in the room's colour with the first faces on its roster, then the
// name, what it is for, its counts, its door, and where the reader stands at that door (with the Apply act when they clear it).
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { DemoMark } from "@/ui/prim";
import { applyAction } from "@/app/_actions/societies";
import type { DirectoryRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DoorMark, doorSpec, doorWord } from "./door";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Faced } from "@/ui/FaceName";
import { Tilt } from "@/ui/fx/Tilt";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };

export function RoomCard({ s, gate }: { s: DirectoryRoom; gate: Gate }) {
  const h = s.hue;
  const extra = Number(s.member_count) - s.seats.length;
  const ink = { color: h.deep };
  return (
    <article className="rc-card rounded-[20px] overflow-hidden grid content-start min-w-0" style={{ background: h.room, color: h.deep, "--rc": h.solid } as React.CSSProperties}>
      <Tilt max={6} className="relative h-[112px] overflow-hidden" style={{ background: h.solid }}>
        <Band seed={s.id} />
        <span aria-hidden className="absolute inset-0 fx-sheen" />
        <div className="absolute inset-0 grid place-items-center px-3">
          {s.seats.length === 0 ? <span className="rounded-full bg-surface px-3 py-1 text-[12px] font-semibold" style={ink}>Nobody inside yet</span> : (
            // the prototype's face row: each company's identity square, overlapped, ringed in the room's colour; the name is in its title
            <span className="flex items-center">
              {s.seats.map((m, i) => <span key={m.handle} title={m.name} className="rc-face block rounded-[10px]" style={{ marginLeft: i ? -8 : 0, zIndex: s.seats.length - i, outline: `2px solid ${h.solid}`, "--i": i } as React.CSSProperties}><IdentitySquare handle={m.handle} size={34} /></span>)}
              {extra > 0 && <span className="grid place-items-center rounded-[10px] bg-surface text-[11.5px] font-bold" style={{ width: 34, height: 34, marginLeft: -8, color: h.deep, outline: `2px solid ${h.solid}` }}>+{extra}</span>}
            </span>
          )}
        </div>
      </Tilt>
      <div className="p-[18px] grid gap-3 content-start">
        <div className="grid gap-1.5">
          <span className="flex items-center gap-2 flex-wrap">
            <Link href={`/societies/${s.slug}`} className="text-[17.5px] font-bold tracking-[-0.026em] hover:underline">{s.name}</Link>
            {s.member && <span className="inline-flex items-center gap-1 text-[10.5px] font-bold"><svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M2.4 6.3l2.4 2.4 4.8-5.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>IN</span>}
            {s.demo && <DemoMark />}
          </span>
          <p className="text-[13px] leading-[1.4] line-clamp-2">{s.purpose}</p>
          <span className="text-[11.5px]">run by <Faced face={s.owner_face}>{s.owner_name}</Faced></span>
        </div>
        <div className="flex gap-x-5 gap-y-2 flex-wrap">
          {[{ v: Number(s.member_count), l: noun(Number(s.member_count), "member") }, { v: s.openWork, l: s.openWork === null ? "open work, members only" : "open work inside" }, { v: s.confirmed, l: "confirmed by members since joining" }].map((x) => (
            <span key={x.l} className="grid gap-0.5"><span className="font-display font-[800] text-[20px] tracking-[-0.035em] leading-none">{x.v ?? "—"}</span><span className="text-[10.5px]">{x.l}</span></span>
          ))}
        </div>
        <span className="inline-flex items-center gap-2 text-[11.5px] font-semibold"><DoorMark kind={s.door_kind} ink={h.deep} />Door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</span>
        {s.member && <Link href={`/societies/${s.slug}`} className="justify-self-start rounded-full bg-surface px-4 py-2 text-[13px] font-semibold text-ink hover:bg-sunk">Open the room →</Link>}
        {!s.member && (
          <div className="rounded-[14px] bg-surface p-3 grid gap-1.5 text-[12.5px] text-ink">
            {s.waiting ? <span className="font-semibold">Your application is in the queue; the room decides.</span> /* said here as on the room's page (25 T-2) */ : s.verdict ? <>
              <span className="font-semibold">{s.verdict.clears ? (s.full ? "You clear the door; your plan is full" : s.verdict.auto ? "You clear the door" : "You may apply") : s.verdict.removed ? "A runner removed you" : s.verdict.refused ? "The room refused you" : "You do not clear the door yet"}</span>
              {s.verdict.gauge && <span className="text-ink-2">needs {s.verdict.gauge.needs}, you have {s.verdict.gauge.value}</span>}
              {!s.verdict.clears && <span className="text-ink-2">{s.verdict.wouldPass}</span>}
              {/* the plan's seats are said in place of Apply, with what lifts them (Plans p3) */}
              {s.verdict.clears && s.full && <span className="text-ink-2">{s.full} <Link href="/premium" className="underline font-semibold text-ink">See the plans</Link></span>}
              {s.verdict.clears && !s.full && <ActForm gate={gate} action={applyAction} submit={s.verdict.auto ? "Join" : "Apply"} tone="dark" follow={false} className="[&>div]:mt-1"><input type="hidden" name="societyId" value={s.id} /></ActForm>}
            </> : <span className="text-ink-2">{s.door_description}</span>}
          </div>
        )}
      </div>
    </article>
  );
}

/** The band's ground (pantara1 SocietyCard "the field"): light from the top left and six pale strips, tilted by the room's own id so no two
 *  rooms share a band. Decoration only. */
function Band({ seed }: { seed: string }) {
  let n = 2166136261; for (let i = 0; i < seed.length; i++) { n ^= seed.charCodeAt(i); n = Math.imul(n, 16777619); } n >>>= 0;
  const id = `rb${n.toString(36)}`;
  return (
    <svg viewBox="0 0 300 112" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0.6" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0.3" /><stop offset="100%" stopColor="#000" stopOpacity="0.2" /></linearGradient></defs>
      <rect width="300" height="112" fill={`url(#${id})`} />
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={-30} y={6 + i * 19} width={360} height={6 + (i % 3) * 4} rx="3" fill="#fff" opacity={0.06 + (i % 3) * 0.04} transform={`rotate(${((n >> (i * 3)) % 12) - 6} 150 56)`} />)}
    </svg>
  );
}
