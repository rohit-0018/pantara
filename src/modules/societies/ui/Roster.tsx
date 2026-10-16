// Who is in the room, with each score under its own audience rule, and the runner's acts on each seat.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { H } from "@/ui/proto";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { Seat } from "./door";

type Gate = { ok: true } | { ok: false; why: string };

export function Roster({ s, gate, me }: { s: SocietyRoom; gate: Gate; me: string | null | undefined }) {
  return (
    <section className="grid gap-3.5">
      <H>Members · {s.members.length}</H>
      <ul className="rounded-[20px] bg-surface p-5 grid gap-3">{s.members.map((m) => (
        <li key={m.company_id} className="grid gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Seat name={m.name} ring={s.hue.solid} ink={s.hue.deep} size={28} />
            <Link className="text-[13.5px] font-semibold hover:underline truncate" href={`/record/${m.handle}`}>{m.name}</Link>
            <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: s.hue.room, color: s.hue.deep }}>{m.role}</span>
            {m.score !== null && <span className="ml-auto text-[12.5px] text-ink-2 whitespace-nowrap">score <b className="text-ink">{m.score}</b></span>}
          </div>
          {s.runner && m.company_id !== me && (
            <div className="flex gap-2 flex-wrap pl-[38px]">
              <ActForm gate={gate} action={A.removeSocietyMemberAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /></ActForm>
              {s.me === "owner" && <ActForm gate={gate} action={A.transferRunningAction} submit="Hand running over" tone="line" follow={false}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /></ActForm>}
            </div>
          )}
        </li>
      ))}</ul>
    </section>
  );
}
