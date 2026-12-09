// Who is in the society, as a quiet side card: each company by its mark, with its part and its score under its own audience rule. A
// runner's acts on a seat (remove, make an admin, hand the running over) fold under the row behind Manage, so the list stays a list
// (2026-12-07). The companies a runner removed are listed under it, each with the way back in.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Input } from "@/ui/prim";
import { IdentitySquare } from "@/ui/IdentitySquare";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { Faced } from "@/ui/FaceName";
import { COUNT, SIDE, SIDE_H } from "./type";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };
const ROLE: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member" };

export function Roster({ s, gate, me, tz }: { s: SocietyRoom; gate: Gate; me: string | null | undefined; tz?: Fmt }) {
  return (
    <section aria-labelledby="members-h" className={SIDE}>
      <h2 id="members-h" className={SIDE_H}>Members <span className={COUNT}>{s.members.length}</span></h2>
      <ul className="grid -mx-2">{s.members.map((m, i) => (
        <li key={m.company_id} className="soc-seat grid gap-2 rounded-[12px] px-2 py-2" style={{ "--i": i } as React.CSSProperties}>
          <div className="flex items-center gap-3 min-w-0">
            <IdentitySquare handle={m.handle} size={32} />
            <span className="grid min-w-0 flex-1">
              <Link className="text-[14px] font-semibold text-ink hover:underline underline-offset-2 truncate" href={`/record/${m.handle}`}><Faced face={m.face}>{m.name}</Faced></Link>
              <span className="text-[12.5px] text-ink-2">{ROLE[m.role] ?? m.role}</span>
            </span>
            {m.score !== null && <span className="shrink-0 inline-flex items-center h-6 px-2 rounded-full bg-sunk text-[11.5px] font-semibold text-ink-2 tabular-nums" title="Trust Score, out of 100">Score {m.score}</span>}
          </div>
          {s.runner && m.company_id !== me && (
            <details className="pl-[44px] [&>summary::-webkit-details-marker]:hidden">
              <summary className="cursor-pointer list-none w-fit text-[12.5px] font-semibold text-ink-2 hover:text-ink">Manage</summary>
              <div className="flex gap-2 flex-wrap pt-2 [&>form>div]:mt-0">
                {/* removing asks why and asks first: they are told the reason and stay out until a runner lets them back (25 T-1) */}
                {m.role !== "owner" && <ActForm gate={gate} action={A.removeSocietyMemberAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${m.name}? They are told your reason and cannot rejoin until a runner lets them back in.`} className="flex gap-1 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /><Input name="reason" required minLength={3} maxLength={1000} aria-label={`Why ${m.name} is removed`} placeholder="Why: they are told" className="py-1 w-44 bg-surface" /></ActForm>}
                {/* the owner names admins who run the room beside it and take it on if the owner stops acting (SPEC L331) */}
                {s.me === "owner" && m.role !== "owner" && <ActForm gate={gate} action={A.setSocietyRoleAction} submit={m.role === "admin" ? "Make member" : "Make admin"} tone="line" follow={false} confirm={m.role === "admin" ? `Make ${m.name} a plain member again? They stop admitting, refusing and removing.` : `Make ${m.name} an admin? They admit, refuse and remove, set the door and invite, and take the running on if your company stops acting.`}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /><input type="hidden" name="admin" value={m.role === "admin" ? "no" : "yes"} /></ActForm>}
                {s.me === "owner" && <ActForm gate={gate} action={A.transferRunningAction} submit="Hand running over" tone="line" follow={false} confirm={`Hand the running of ${s.name} to ${m.name}? They run the room from now on, and you stay on as an admin.`}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /></ActForm>}
              </div>
            </details>
          )}
        </li>
      ))}</ul>
      {s.runner && s.removed.length > 0 && (
        <div className="grid gap-2.5 pt-3.5 border-t border-line">
          <h3 className="text-[13px] font-semibold text-ink-2">Removed <span className={COUNT}>{s.removed.length}</span></h3>
          {s.removed.map((r) => (
            <div key={r.company_id} className="rounded-[14px] bg-sunk p-3 grid gap-2 text-[13px]">
              <span><Link className="font-semibold text-ink hover:underline underline-offset-2" href={`/record/${r.handle}`}><Faced face={r.face}>{r.name}</Faced></Link>{r.removed_at && <span className="text-ink-2"> · {fmtDate(r.removed_at, tz)}</span>}{r.removed_reason && <span className="text-ink-2"> · {r.removed_reason}</span>}</span>
              <ActForm gate={gate} action={A.readmitSocietyMemberAction} submit="Invite them back in" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={r.company_id} /></ActForm>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
