// One room's head, flat as the house draws a page head: its sign in its colour, its door, its name, what it is for, who runs it, and the
// reader's place in it (a member: post a job here, leave, say something; outside: the door panel below says where they stand). What its
// members have produced is one hairline strip of figures. The drawn door beside the name went (2026-11-27).
import Link from "next/link";
import { fmt } from "@/core/money";
import { Fig, compact } from "@/ui/proto";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DoorMark, Seat, doorSpec, doorWord } from "./door";
import { RoomSign } from "./RoomCard";
import { Faced } from "@/ui/FaceName";
import { IdentitySquare } from "@/ui/IdentitySquare";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };
const ROLE: Record<string, string> = { owner: "You run this room", admin: "You are an admin here", member: "You are a member" };

export function RoomHero({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  const h = s.hue;
  const vol = compact(s.produced.gbp, "GBP", false, true);
  const figs = [
    <Fig key="in" value={s.member_count} label="in the room" size={26} />,
    <Fig key="done" value={s.produced.jobs} label={`${noun(s.produced.jobs, "job")} its members completed`} sub="confirmed since each joined" size={26} />,
    <Fig key="fields" value={s.produced.fields} label={`${noun(s.produced.fields, "field")} covered`} size={26} />,
    ...(s.produced.gbp ? [<Fig key="gbp" value={vol.figure} prefix={vol.symbol} unit={vol.unit} label="confirmed volume" money={{ minor: s.produced.gbp, currency: "GBP" }} sub={fmt(s.produced.gbp, "GBP")} size={26} />] : []),
  ];
  return (
    <header className="grid gap-5">
      {/* the room's cover (the user, 2026-12-03: "societies are dry"): its own colour, flat, the faces of the companies in it popping in
          one after another, the sign standing over its foot */}
      <div aria-hidden className="soc-cover" style={{ background: h.room }}>
        <span className="soc-cover-faces">
          {s.members.slice(0, 12).map((m, i) => <span key={m.company_id} className="soc-cover-face" style={{ "--i": i } as React.CSSProperties}><IdentitySquare handle={m.handle} size={40} /></span>)}
          {s.members.length > 12 && <span className="soc-cover-more" style={{ color: h.deep }}>+{s.members.length - 12}</span>}
        </span>
      </div>
      <div className="grid gap-4 min-w-0">
        <div className="flex items-start gap-4 min-w-0 pl-4 md:pl-6">
          <span className="soc-sign-ring relative z-[1] rounded-[16px] shrink-0 -mt-12"><RoomSign name={s.name} solid={h.solid} size={64} /></span>
          <div className="grid gap-2 min-w-0">
            <h1 className="font-display font-[800] text-[28px] md:text-[40px] leading-[0.98] tracking-[-0.035em]">{s.name}{s.demo && <DemoMark />}</h1>
            <span className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[13px] text-ink-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sunk px-2.5 py-1 font-semibold text-ink"><DoorMark kind={s.door_kind} ink="currentColor" />Door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</span>
              <span>{s.door_description}</span>
            </span>
          </div>
        </div>
        <p className="text-[15px] leading-[1.5] max-w-[70ch]">{s.purpose}</p>
        {s.owner && <div className="flex gap-2.5 items-center text-[13px]"><span className="text-ink-3">Run by</span><Seat name={s.owner.name} ring={h.solid} ink={h.deep} size={24} /><Link href={`/record/${s.owner.handle}`} className="font-semibold hover:underline"><Faced face={s.owner.face}>{s.owner.name}</Faced></Link></div>}
        {s.me && (
          <div className="flex gap-2 flex-wrap items-center [&>form>div]:mt-0">
            <span className="inline-flex items-center rounded-full bg-sunk px-3 h-9 text-[13px] font-semibold">{ROLE[s.me] ?? "You are in this room"}</span>
            <ButtonLink href={`/jobs/new?society=${s.id}`} tone="brand">Post a job to this room</ButtonLink>
            <ActForm gate={gate} action={A.leaveAction} submit="Leave" tone="line" confirm={`Leave ${s.name}? You lose its posts and its room-only work, and come back only through its door.`}><input type="hidden" name="societyId" value={s.id} /></ActForm>
            <Link href="#room" className="text-[13px] font-semibold underline underline-offset-2">Say something in the room</Link>
          </div>
        )}
      </div>
      <ul className={`grid grid-cols-2 ${figs.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]`}>
        {figs.map((f, i) => <li key={f.key} className={`bg-surface px-4 md:px-5 py-4 min-w-0 ${figs.length % 2 && i === figs.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}>{f}</li>)}
      </ul>
    </header>
  );
}
