// One room's head, in the room's own colour: its door (drawn standing as open as it is hard to pass), its name, what it is for, who runs it, what its members have produced,
// and the reader's place in it (member: leave, post a job here; outside: the door panel below says where they stand).
import Link from "next/link";
import { fmt } from "@/core/money";
import { PRoom, Label, Fig, Chip, compact } from "@/ui/proto";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DOORS, DoorMark, Seat, doorSpec, doorWord } from "./door";
import { Leaf } from "./Hall";
import { Faced } from "@/ui/FaceName";
import { Tilt } from "@/ui/fx/Tilt";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };

export function RoomHero({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  const h = s.hue;
  const vol = compact(s.produced.gbp, "GBP", false, true);
  return (
    <PRoom tone="hue" hue={h} className="grid gap-7">
      <div className="flex justify-between gap-8 flex-wrap items-end">
        <div className="rh-stage min-w-0">
        <HeroDoor s={s} />
        <div className="rise-stagger grid gap-3.5 max-w-[620px] min-w-0">
          <div className="flex gap-2 flex-wrap items-center">
            <span className="hue-ink contents" style={{ "--hue-ink": h.deep } as React.CSSProperties}><Chip hue={{ solid: h.solid, room: "var(--color-surface)", deep: "var(--hue-ink-on)" }}><DoorMark kind={s.door_kind} ink="var(--hue-ink-on)" />Door: {doorWord(s.door_kind)}{doorSpec(s.door_kind, s.door_params)}</Chip></span>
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

const WIDEST = 80; // degrees: ajar is how much leaf still shows, so open to all stands near 70 and an invitation near 10

/** The room's door, as open as its kind; a vote door opens with the first queued application's votes when the reader may see them. */
function HeroDoor({ s }: { s: SocietyRoom }) {
  const first = s.votes ? s.queue[0] : undefined;
  const deg = first ? Math.max(6, Math.min(1, first.yes / Math.max(1, s.threshold)) * 70) : (1 - (DOORS[s.door_kind]?.ajar ?? 0.5)) * WIDEST;
  const state = s.me ? "in" : s.verdict?.clears ? "clear" : "locked";
  return (
    <div aria-hidden className="rh-door" style={{ "--rest": `${deg}deg`, "--spill": Math.sin((deg * Math.PI) / 180).toFixed(3), "--casing": s.hue.deep } as React.CSSProperties}>
      <span className="rh-floor" />
      <span className="hall-frame">
        <span className="hall-light" />
        <span className="hall-wedge" />
        <Leaf state={state} />
      </span>
    </div>
  );
}
