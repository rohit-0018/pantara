// A room in the directory, as the house draws a card (flat surface, hairline foot): the room's sign in its colour, its name, what it is for,
// the first faces on its roster, its counts, its door, and at the foot where the reader stands at that door, with Join or Apply when they
// clear it. No lamp, no arch, no tilt: being inside is said in words.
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
  const h = s.hue;
  const extra = Number(s.member_count) - s.seats.length;
  const counts = [
    { v: Number(s.member_count), l: noun(Number(s.member_count), "member") },
    ...(s.openWork === null ? [] : [{ v: s.openWork, l: "open work inside" }]), // members only: an outsider gets no count, not a zero
    { v: s.confirmed, l: "confirmed since joining" },
  ];
  return (
    <article className="soc-card rounded-[22px] bg-surface border border-line grid content-start min-w-0 h-full" style={{ "--rc": h.solid } as React.CSSProperties}>
      <div className="p-5 grid gap-3.5 content-start">
        <div className="flex items-start gap-3 min-w-0">
          <RoomSign name={s.name} solid={h.solid} />
          <div className="grid gap-0.5 min-w-0">
            <span className="flex items-center gap-2 flex-wrap min-w-0">
              <Link href={`/societies/${s.slug}`} className="text-[16.5px] font-bold tracking-[-0.02em] leading-tight hover:underline">{s.name}</Link>
              {s.demo && <DemoMark />}
            </span>
            <span className="text-[12.5px] text-ink-3">Run by <Faced face={s.owner_face}>{s.owner_name}</Faced></span>
          </div>
          {s.member && <span className="ml-auto shrink-0 rounded-full bg-sunk px-2.5 py-1 text-[12px] font-semibold text-ink-2">You&apos;re in</span>}
        </div>
        <p className="text-[13.5px] leading-[1.45] text-ink-2 line-clamp-2">{s.purpose}</p>
        {s.seats.length > 0 && (
          // the first companies on its roster, overlapped; each one's name is its title
          <span className="flex items-center">
            {s.seats.map((m, i) => <span key={m.handle} title={m.name} className="rc-face block rounded-[8px]" style={{ marginLeft: i ? -6 : 0, zIndex: s.seats.length - i, boxShadow: "0 0 0 2px var(--color-surface)", "--i": i } as React.CSSProperties}><IdentitySquare handle={m.handle} size={26} /></span>)}
            {extra > 0 && <span className="ml-2 text-[12px] font-semibold text-ink-3">+{extra}</span>}
          </span>
        )}
        <div className="flex gap-x-5 gap-y-2 flex-wrap">
          {counts.map((x) => <span key={x.l} className="grid gap-0.5"><b className="font-display font-[800] text-[19px] tracking-[-0.03em] leading-none tabular-nums">{x.v}</b><span className="text-[12px] text-ink-3">{x.l}</span></span>)}
        </div>
        <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-ink-2"><DoorMark kind={s.door_kind} ink="currentColor" />Door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</span>
      </div>
      <div className="mt-auto border-t border-line px-5 py-3.5 grid gap-1.5 text-[13px]">
        {s.member ? <Link href={`/societies/${s.slug}`} className="justify-self-start font-semibold text-ink hover:underline">Open the room →</Link>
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
