// One room's head, in the room's own colour: its door, its name, what it is for, who runs it, what its members have produced,
// and the reader's place in it (member: leave, post a job here; outside: the door panel below says where they stand).
import Link from "next/link";
import { fmt } from "@/core/money";
import { PRoom, Label, Fig, Chip, compact } from "@/ui/proto";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DoorMark, Seat, doorSpec, doorWord } from "./door";
import { Faced } from "@/ui/FaceName";
import { Tilt } from "@/ui/fx/Tilt";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };

export function RoomHero({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  const h = s.hue;
  const vol = compact(s.produced.gbp, "GBP", false, true);
  return (
    <PRoom tone="hue" hue={h} className="grid gap-7">
      <svg aria-hidden viewBox="0 0 15 15" className="rh-glyph" fill="none" stroke={h.solid} strokeWidth=".5" strokeLinejoin="round"><path d="M1.6 13.4V2.2A0.9 0.9 0 0 1 2.7 1.3l7.6 1.1v10.9Z" /><path d="M10.3 2.4 13.4 1v13l-3.1-1.2Z" /></svg>
      <div className="flex justify-between gap-8 flex-wrap items-end">
        <div className="rise-stagger grid gap-3.5 max-w-[620px] min-w-0">
          <div className="flex gap-2 flex-wrap items-center">
            <Chip hue={{ solid: h.solid, room: "var(--color-surface)", deep: h.deep }}><DoorMark kind={s.door_kind} ink={h.deep} />Door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</Chip>
            <span className="text-[13px]">{s.door_description}</span>
          </div>
          <h1 className="font-display font-[800] text-[32px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">{s.name}{s.demo && <DemoMark />}</h1>
          <p className="text-[15px] leading-[1.45]">{s.purpose}</p>
          {s.owner && <div className="flex gap-2.5 items-center"><Label tone={h.deep}>Run by</Label><Seat name={s.owner.name} ring={h.solid} ink={h.deep} size={24} /><Link href={`/record/${s.owner.handle}`} className="text-[13px] font-semibold hover:underline"><Faced face={s.owner.face}>{s.owner.name}</Faced></Link></div>}
          {s.me && (
            <div className="flex gap-2 flex-wrap items-center [&>form>div]:mt-0">
              <span className="inline-flex items-center rounded-full bg-surface px-3 h-8 text-[12.5px] font-semibold">you are {s.me}</span>
              <ButtonLink href={`/jobs/new?society=${s.id}`} tone="brand">Post a job to this room</ButtonLink>
              <ActForm gate={gate} action={A.leaveAction} submit="Leave" tone="line" confirm={`Leave ${s.name}? You lose its posts and its room-only work, and come back only through its door.`}><input type="hidden" name="societyId" value={s.id} /></ActForm>
              <Link href="#room" className="text-[13px] font-semibold underline">Say something in the room</Link>
            </div>
          )}
        </div>
        <Tilt max={5} className="rh-figs grid grid-cols-2 gap-x-8 gap-y-5">
          <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
          <Fig value={s.member_count} label="in the room" />
          <Fig value={s.produced.jobs} label={`${noun(s.produced.jobs, "job")} its members completed`} sub="confirmed since each joined, not what they say" />
          <Fig value={s.produced.fields} label={`${noun(s.produced.fields, "field")} covered`} />
          {s.produced.gbp ? <Fig value={vol.figure} prefix={vol.symbol} unit={vol.unit} label="confirmed volume (GBP)" money={{ minor: s.produced.gbp, currency: "GBP" }} sub={fmt(s.produced.gbp, "GBP")} /> : null}
        </Tilt>
      </div>
    </PRoom>
  );
}
