// Running a society, as the runners' side cards (2026-12-07): the applications waiting on them first (admit, or refuse with a reason),
// then who can join (the door, set in place) and inviting a company by its handle. Members of a voting society, runners too, vote on
// the same queue (Vote). Every form keeps its act and its gate.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { DoorFields } from "./door";
import type { Params } from "../doors";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { plural } from "@/ui/words";
import { Faced } from "@/ui/FaceName";
import { CHIP, COUNT, SIDE, SIDE_H } from "./type";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };
const OWNERS = <span className={`${CHIP} !h-6 !text-[11.5px] bg-sunk text-ink-2`}>Admins only</span>;

/** The applications waiting on the runners: admit, or refuse with a reason the applicant is told. */
export function Applications({ s, gate, tz }: { s: SocietyRoom; gate: Gate; tz: Fmt }) {
  if (s.queue.length === 0) return null;
  return (
        <section aria-labelledby="queue-h" className={SIDE}>
          <div className="flex items-center justify-between gap-3"><h2 id="queue-h" className={SIDE_H}>Applications <span className={COUNT}>{s.queue.length}</span></h2>{OWNERS}</div>
          {s.votes && s.members.length < s.threshold && <p className="text-[12.5px] leading-[1.45] text-ink-2">{plural(s.members.length, "member")}, fewer than the {plural(s.threshold, "vote")} needed, so the vote cannot admit anyone. Decide here, or lower the votes needed.</p>}
          <ul className="grid gap-2.5">{s.queue.map((q) => (
            <li key={q.id} className="rounded-[14px] bg-sunk p-3 grid gap-2.5 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <IdentitySquare handle={q.handle} size={32} />
                <span className="grid min-w-0 flex-1">
                  <Link className="text-[14px] font-semibold text-ink hover:underline underline-offset-2 truncate" href={`/record/${q.handle}`}><Faced face={q.face}>{q.name}</Faced></Link>
                  <span className="text-[12.5px] text-ink-2">{fmtDate(q.created_at, tz)}{s.votes && <> · {q.yes} of {plural(s.threshold, "vote")}</>}</span>
                </span>
                {q.score !== null && <span className="shrink-0 inline-flex items-center h-6 px-2 rounded-full bg-surface text-[11.5px] font-semibold text-ink-2 tabular-nums" title="Trust Score, out of 100">Score {q.score}</span>}
              </div>
              {q.full && <span className="text-[12.5px] text-ink-2">{q.full}</span>}
              <div className="grid gap-2 [&>form>div]:mt-0">
                <ActForm gate={gate} action={A.decideApplicationAction} submit="Admit" tone="dark" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="decision" value="admit" /></ActForm>
                <ActForm gate={gate} action={A.decideApplicationAction} submit="Refuse" tone="line" follow={false} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center [&>div]:mt-0"><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="decision" value="refuse" /><Input name="reason" required maxLength={1000} aria-label="Why they are refused" placeholder="Why: they are told" className="py-1.5 w-full bg-surface" /></ActForm>
              </div>
            </li>
          ))}</ul>
        </section>
  );
}

/** Who can join, set in place, and inviting a company by its handle. */
export function Running({ s, gate, fields }: { s: SocietyRoom; gate: Gate; fields: { id: string; name: string }[] }) {
  return (
    <>
      <section aria-labelledby="door-h" className={SIDE}>
        <div className="flex items-center justify-between gap-3"><h2 id="door-h" className={SIDE_H}>Who can join</h2>{OWNERS}</div>
        <ActForm gate={gate} action={A.setDoorAction} submit="Set door" tone="line" follow={false} className="grid gap-2 items-end">
          <input type="hidden" name="societyId" value={s.id} />
          <DoorFields fields={fields} kind={s.door_kind} params={s.door_params as Params} />
        </ActForm>
      </section>
      <section aria-labelledby="invite-h" className={SIDE}>
        <div className="flex items-center justify-between gap-3"><h2 id="invite-h" className={SIDE_H}>Invite a company</h2>{OWNERS}</div>
        <ActForm gate={gate} action={A.inviteToSocietyAction} submit="Invite" tone="line" follow={false} className="grid gap-2 items-end"><input type="hidden" name="societyId" value={s.id} /><Field label="Their handle (as on their record)"><Input name="companyId" required /></Field></ActForm>
      </section>
    </>
  );
}

export function Vote({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  return (
    <section aria-labelledby="vote-h" className={SIDE}>
      <div className="flex items-baseline justify-between gap-3"><h2 id="vote-h" className={SIDE_H}>Vote <span className={COUNT}>{s.queue.length}</span></h2><span className="text-[12px] text-ink-3">{plural(s.threshold, "vote")} to admit</span></div>
      <ul className="grid gap-2.5">{s.queue.map((q) => (
        <li key={q.id} className="rounded-[14px] bg-sunk p-3 grid gap-2.5 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <IdentitySquare handle={q.handle} size={32} />
            <span className="grid min-w-0 flex-1">
              <span className="text-[14px] font-semibold text-ink truncate"><Faced face={q.face}>{q.name}</Faced></span>
              <span className="text-[12.5px] text-ink-2">{q.yes} of {s.threshold}</span>
            </span>
          </div>
          {q.full && <span className="text-[12.5px] text-ink-2">{q.full}</span>}
          <div className="flex gap-1.5 flex-wrap [&>form>div]:mt-0">
            <ActForm gate={gate} action={A.voteAction} submit="For" tone="dark" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="vote" value="yes" /></ActForm>
            <ActForm gate={gate} action={A.voteAction} submit="Against" tone="line" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="vote" value="no" /></ActForm>
          </div>
        </li>
      ))}</ul>
    </section>
  );
}
