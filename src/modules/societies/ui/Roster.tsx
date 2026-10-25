// Who is in the room, with each score under its own audience rule, and the runner's acts on each seat.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Input } from "@/ui/prim";
import { H } from "@/ui/proto";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { Seat } from "./door";

type Gate = { ok: true } | { ok: false; why: string };

export function Roster({ s, gate, me, tz }: { s: SocietyRoom; gate: Gate; me: string | null | undefined; tz?: Fmt }) {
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
              {/* removing asks why and asks first: they are told the reason and stay out until a runner lets them back (25 T-1) */}
              <ActForm gate={gate} action={A.removeSocietyMemberAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${m.name}? They are told your reason and cannot rejoin until a runner lets them back in.`} className="flex gap-1 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /><Input name="reason" required minLength={3} maxLength={1000} aria-label={`Why ${m.name} is removed`} placeholder="why, they are told" className="py-1 w-44 bg-surface" /></ActForm>
              {s.me === "owner" && <ActForm gate={gate} action={A.transferRunningAction} submit="Hand running over" tone="line" follow={false} confirm={`Hand the running of ${s.name} to ${m.name}? They run the room from now on, and you stay on as an admin.`}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /></ActForm>}
            </div>
          )}
        </li>
      ))}</ul>
      {s.runner && s.removed.length > 0 && (
        <div className="rounded-[20px] bg-surface p-5 grid gap-2.5">
          <H sub="They stay out until a runner invites them back; they are in again once they accept.">Removed · {s.removed.length}</H>
          {s.removed.map((r) => (
            <div key={r.company_id} className="rounded-[14px] bg-sunk p-3 grid gap-1.5 text-[13px]">
              <span><Link className="font-semibold underline" href={`/record/${r.handle}`}>{r.name}</Link>{r.removed_at && <> · removed {fmtDate(r.removed_at, tz)}</>}{r.removed_reason && <> · {r.removed_reason}</>}</span>
              <ActForm gate={gate} action={A.readmitSocietyMemberAction} submit="Invite them back in" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={r.company_id} /></ActForm>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
