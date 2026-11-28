// A room in the directory (2026-11-28, Kirill through the user: "card styling like this looks better", pantara1's room cards, "but maintain
// our colour scheme, don't use the multiple colour scheme"): a banner over the card, every room's the same light persimmon with its faint
// stripes, the first companies on its roster as one row of faces on it; under it the name, whether you are in, what it is for, its counts
// and its door; at the foot where the reader stands at that door, with Join or Apply when they clear it.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { DemoMark } from "@/ui/prim";
import { applyAction } from "@/app/_actions/societies";
import type { DirectoryRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DoorMark, doorSpec, doorWord } from "./door";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Faced } from "@/ui/FaceName";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };

/** The room's sign: its initials on a square of its colour, ink on it as on every solid. */
export function RoomSign({ name, solid, size = 40 }: { name: string; solid: string; size?: number }) {
  const initials = name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";
  return <span aria-hidden className="grid place-items-center shrink-0 rounded-[12px] font-display font-[800] tracking-[-0.02em]" style={{ width: size, height: size, fontSize: Math.round(size * 0.38), background: solid, color: "#1b1420" }}>{initials}</span>;
}

export function RoomCard({ s, gate }: { s: DirectoryRoom; gate: Gate }) {
  const extra = Number(s.member_count) - s.seats.length;
  const counts = [
    { v: Number(s.member_count), l: noun(Number(s.member_count), "member") },
    ...(s.openWork === null ? [] : [{ v: s.openWork, l: "open work inside" }]), // members only: an outsider gets no count, not a zero
    { v: s.confirmed, l: "confirmed since joining" },
  ];
  return (
    <article className="soc-card rounded-[22px] bg-surface border border-line grid grid-rows-[auto_1fr_auto] overflow-hidden min-w-0 h-full">
      {/* the banner: one colour for every room, the faces of its first companies on it, each one's name its title */}
      {/* the house's grey, so the white row of faces stands out on it (user 2026-11-28: "put the div here with some bg, so it looks good";
          "use gray not orange") */}
      <div className="soc-banner relative grid place-items-center h-[112px] px-4 bg-sunk">
        {s.seats.length > 0
          ? <span className="inline-flex items-center gap-[3px] rounded-[14px] bg-surface p-[5px] shadow-[0_6px_18px_-10px_rgba(27,20,32,.45)] max-w-full overflow-hidden">
              {s.seats.map((m, i) => <span key={m.handle} title={m.name} className="rc-face block shrink-0 rounded-[8px] overflow-hidden" style={{ "--i": i } as React.CSSProperties}><IdentitySquare handle={m.handle} size={30} /></span>)}
              {extra > 0 && <span className="shrink-0 px-1.5 text-[12px] font-bold text-brand-ink tabular-nums">+{extra}</span>}
            </span>
          : <RoomSign name={s.name} solid="var(--color-surface)" size={48} />}
        {s.member && <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[11.5px] font-bold text-ink"><svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>You&apos;re in</span>}
      </div>
      <div className="p-5 grid gap-3 content-start">
        <div className="grid gap-0.5 min-w-0">
          <span className="flex items-center gap-2 flex-wrap min-w-0">
            <Link href={`/societies/${s.slug}`} className="font-display font-[800] text-[18px] tracking-[-0.025em] leading-tight hover:underline">{s.name}</Link>
            {s.demo && <DemoMark />}
          </span>
          <span className="text-[12.5px] text-ink-3">Run by <Faced face={s.owner_face}>{s.owner_name}</Faced></span>
        </div>
        <p className="text-[13.5px] leading-[1.45] text-ink-2 line-clamp-2">{s.purpose}</p>
        <div className="flex gap-x-6 gap-y-2 flex-wrap">
          {counts.map((x) => <span key={x.l} className="grid gap-1"><b className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-none tabular-nums">{x.v}</b><span className="text-[12px] text-ink-3">{x.l}</span></span>)}
        </div>
        <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-ink-2"><DoorMark kind={s.door_kind} ink="currentColor" />Door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</span>
      </div>
      <div className="border-t border-line px-5 py-3.5 grid gap-1.5 text-[13px]">
        {s.member ? <Link href={`/societies/${s.slug}`} className="justify-self-start font-semibold text-ink underline underline-offset-4 decoration-line hover:decoration-ink">Open the room</Link>
          : s.waiting ? <span className="font-semibold">Your application is in the queue; the room decides.</span> /* said here as on the room's page (25 T-2) */
          : s.verdict ? <>
            <span className="font-semibold">{s.verdict.clears ? (s.full ? "You clear the door; your plan is full" : s.verdict.auto ? "You clear the door" : "You may apply") : s.verdict.removed ? "A runner removed you" : s.verdict.refused ? "The room refused you" : "You do not clear the door yet"}</span>
            {s.verdict.gauge && <span className="text-ink-2">Needs {s.verdict.gauge.needs}, you have {s.verdict.gauge.value}</span>}
            {!s.verdict.clears && s.verdict.wouldPass && <span className="text-ink-2">{s.verdict.wouldPass}</span>}
            {/* the plan's seats are said in place of Apply, with what lifts them (Plans p3) */}
            {s.verdict.clears && s.full && <span className="text-ink-2">{s.full} <Link href="/premium" className="underline font-semibold text-ink">See the plans</Link></span>}
            {s.verdict.clears && !s.full && <ActForm gate={gate} action={applyAction} submit={s.verdict.auto ? "Join" : "Apply"} tone="brand" follow={false} className="[&>div]:mt-1"><input type="hidden" name="societyId" value={s.id} /></ActForm>}
          </> : <span className="text-ink-2">{s.door_description}</span>}
      </div>
    </article>
  );
}
