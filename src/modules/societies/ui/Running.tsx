// Running the room: set the door, invite by handle, and decide the queue (admit, or refuse with a reason). Members of a voting
// room who do not run it vote on the same queue.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Select } from "@/ui/prim";
import { H, Label } from "@/ui/proto";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { plural } from "@/ui/words";

type Gate = { ok: true } | { ok: false; why: string };

export function Running({ s, gate, fields, tz }: { s: SocietyRoom; gate: Gate; fields: { id: string; name: string }[]; tz: Fmt }) {
  return (
    <section className="grid gap-3.5">
      <H sub="Only the runners see this.">Running the room</H>
      <div className="rounded-[20px] bg-surface p-5 grid gap-5">
        <ActForm gate={gate} action={A.setDoorAction} submit="Set door" tone="line" follow={false} className="grid sm:grid-cols-2 gap-2 items-end">
          <input type="hidden" name="societyId" value={s.id} />
          <Field label="Door"><Select name="kind" defaultValue={s.door_kind}><option value="open">open</option><option value="score_min">score bar</option><option value="field">field</option><option value="invite">invitation</option><option value="vote">vote</option></Select></Field>
          <Field label="Score bar"><Input name="min" type="number" defaultValue={String((s.door_params as { min?: number }).min ?? 50)} /></Field>
          <Field label="Field"><Select name="fieldId" defaultValue={(s.door_params as { fieldId?: string }).fieldId ?? "PR"}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
          <Field label="Votes"><Input name="threshold" type="number" defaultValue={String(s.threshold)} /></Field>
        </ActForm>
        <ActForm gate={gate} action={A.inviteToSocietyAction} submit="Invite" tone="line" follow={false} className="grid gap-2 items-end"><input type="hidden" name="societyId" value={s.id} /><Field label="Their handle (as on their record)"><Input name="companyId" required /></Field></ActForm>
        {s.queue.length > 0 && (
          <div className="grid gap-2">
            <Label>Applications · {s.queue.length}</Label>
            {s.door_kind === "vote" && s.members.length < s.threshold && <p className="text-[12.5px] text-ink-2">The room has {plural(s.members.length, "member")}, fewer than the {plural(s.threshold, "vote")} needed, so the vote cannot admit anyone. Decide each application here, or lower the votes needed.</p>}
            {s.queue.map((q) => (
              <div key={q.id} className="rounded-[14px] bg-sunk p-3 grid gap-2 text-[13px]">
                <span><Link className="font-semibold underline" href={`/record/${q.handle}`}>{q.name}</Link>{q.score !== null && <> · score {q.score}</>} · {fmtDate(q.created_at, tz)}{s.door_kind === "vote" && <> · {q.yes} of {s.threshold} votes</>}</span>
                <div className="flex gap-2 flex-wrap items-end">
                  <ActForm gate={gate} action={A.decideApplicationAction} submit="Admit" tone="dark" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="decision" value="admit" /></ActForm>
                  <ActForm gate={gate} action={A.decideApplicationAction} submit="Refuse" tone="line" follow={false} className="flex gap-1 items-end"><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="decision" value="refuse" /><Input name="reason" required maxLength={1000} aria-label="Why they are refused" placeholder="why, they are told" className="py-1 w-44 bg-surface" /></ActForm>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Vote({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  return (
    <section className="grid gap-3.5">
      <H sub={`${plural(s.threshold, "vote")} in favour ${s.threshold === 1 ? "admits" : "admit"} a company.`}>Vote</H>
      <div className="rounded-[20px] bg-surface p-5 grid gap-2">{s.queue.map((q) => (
        <div key={q.id} className="rounded-[14px] bg-sunk p-3 text-[13px] flex items-center justify-between gap-2 flex-wrap">
          <span>{q.name} · {q.yes} of {s.threshold}</span>
          <div className="flex gap-1">
            <ActForm gate={gate} action={A.voteAction} submit="For" tone="dark" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="vote" value="yes" /></ActForm>
            <ActForm gate={gate} action={A.voteAction} submit="Against" tone="line" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="vote" value="no" /></ActForm>
          </div>
        </div>
      ))}</div>
    </section>
  );
}
