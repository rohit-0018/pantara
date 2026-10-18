// A room in the directory, in the prototype's card: a band in the room's colour with the first faces on its roster, then the
// name, what it is for, its counts, its door, and where the reader stands at that door (with the Apply act when they clear it).
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { DemoMark } from "@/ui/prim";
import { applyAction } from "@/app/_actions/societies";
import type { DirectoryRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DoorMark, Seat, doorSpec, doorWord } from "./door";

type Gate = { ok: true } | { ok: false; why: string };

export function RoomCard({ s, gate }: { s: DirectoryRoom; gate: Gate }) {
  const h = s.hue;
  const extra = Number(s.member_count) - s.seats.length;
  const ink = { color: h.deep };
  return (
    <article className="rounded-[20px] overflow-hidden grid content-start min-w-0" style={{ background: h.room, color: h.deep }}>
      <div className="relative h-[104px] grid place-items-center" style={{ background: h.solid }}>
        {s.seats.length === 0 ? <span className="rounded-full bg-surface px-3 py-1 text-[12px] font-semibold" style={ink}>Nobody inside yet</span> : (
          // side by side with a small gap: overlapped by 8px they hid each other's initials (26 V-27)
          <span className="flex items-center gap-1 flex-wrap justify-center px-3">
            {s.seats.map((m) => <Seat key={m.handle} name={m.name} ring={h.solid} ink={h.deep} />)}
            {extra > 0 && <span className="grid place-items-center rounded-[9px] bg-surface text-[11.5px] font-bold" style={{ width: 34, height: 34, color: h.deep, outline: `2px solid ${h.solid}` }}>+{extra}</span>}
          </span>
        )}
      </div>
      <div className="p-[18px] grid gap-3 content-start">
        <div className="grid gap-1.5">
          <span className="flex items-center gap-2 flex-wrap">
            <Link href={`/societies/${s.slug}`} className="text-[17.5px] font-bold tracking-[-0.026em] hover:underline">{s.name}</Link>
            {s.member && <span className="inline-flex items-center gap-1 text-[10.5px] font-bold"><svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M2.4 6.3l2.4 2.4 4.8-5.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>IN</span>}
            {s.demo && <DemoMark />}
          </span>
          <p className="text-[13px] leading-[1.4] line-clamp-2">{s.purpose}</p>
          <span className="text-[11.5px]">run by {s.owner_name}</span>
        </div>
        <div className="flex gap-5">
          {[{ v: Number(s.member_count), l: noun(Number(s.member_count), "member") }, { v: s.openWork, l: s.openWork === null ? "open work, members only" : "open work inside" }, { v: s.confirmed, l: "confirmed by members" }].map((x) => (
            <span key={x.l} className="grid gap-0.5"><span className="font-display font-[800] text-[20px] tracking-[-0.035em] leading-none">{x.v ?? "—"}</span><span className="text-[10.5px]">{x.l}</span></span>
          ))}
        </div>
        <span className="inline-flex items-center gap-2 text-[11.5px] font-semibold"><DoorMark kind={s.door_kind} ink={h.deep} />door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</span>
        {s.member && <Link href={`/societies/${s.slug}`} className="justify-self-start rounded-full bg-surface px-4 py-2 text-[13px] font-semibold text-ink hover:bg-sunk">Open the room →</Link>}
        {!s.member && (
          <div className="rounded-[14px] bg-surface p-3 grid gap-1.5 text-[12.5px] text-ink">
            {s.waiting ? <span className="font-semibold">Your application is in the queue; the room decides.</span> /* said here as on the room's page (25 T-2) */ : s.verdict ? <>
              <span className="font-semibold">{s.verdict.clears ? (s.verdict.auto ? "You clear the door" : "You may apply") : s.verdict.removed ? "A runner removed you" : "You do not clear the door yet"}</span>
              {s.verdict.gauge && <span className="text-ink-2">needs {s.verdict.gauge.needs}, you have {s.verdict.gauge.value}</span>}
              {!s.verdict.clears && <span className="text-ink-2">{s.verdict.wouldPass}</span>}
              {s.verdict.clears && <ActForm gate={gate} action={applyAction} submit={s.verdict.auto ? "Join" : "Apply"} tone="dark" follow={false} className="[&>div]:mt-1"><input type="hidden" name="societyId" value={s.id} /></ActForm>}
            </> : <span className="text-ink-2">{s.door_description}</span>}
          </div>
        )}
      </div>
    </article>
  );
}
