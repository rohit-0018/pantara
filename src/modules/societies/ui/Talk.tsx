// Inside the room: its posts (members only, SPEC §Societies · 10, U4), the box to post, and the open work scoped to it (U5).
import { fmtDateTime, fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Textarea } from "@/ui/prim";
import { H, Empty, JobCard } from "@/ui/proto";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { Seat } from "./door";
import { Faced } from "@/ui/FaceName";

type Gate = { ok: true } | { ok: false; why: string };
type Post = Omit<SocietyRoom["room"][number], "replies">;

function Said({ m, s, tz, small = false }: { m: Post; s: SocietyRoom; tz: Fmt; small?: boolean }) {
  return (
    <div className="grid grid-cols-[26px_minmax(0,1fr)] gap-3">
      <Seat name={m.company_name} ring={s.hue.solid} ink={s.hue.deep} size={small ? 20 : 24} />
      <div className="grid gap-1 min-w-0">
        <span className="flex gap-2 items-baseline flex-wrap text-[13px]"><b><Faced face={m.face}>{m.company_name}</Faced></b>{m.person_name && <span className="text-ink-2">{m.person_name}</span>}<span className="text-[11.5px] text-ink-3">{fmtDateTime(m.created_at, tz)}</span></span>
        <p className={`${small ? "text-[14px]" : "text-[15px]"} leading-[1.55] whitespace-pre-wrap`}>{m.body}</p>
      </div>
    </div>
  );
}

export function Talk({ s, gate, tz }: { s: SocietyRoom; gate: Gate; tz: Fmt }) {
  return (
    <div className="grid gap-7 min-w-0">
      <section id="room" className="grid gap-3.5 scroll-mt-20">
        <H>Inside the room</H>
        {!s.me ? <Empty title="Posts are for members">Posts inside the room are readable by its members only.</Empty> : (
          <div className="rounded-[20px] bg-surface overflow-hidden">
            {s.room.length === 0 ? <p className="text-[13px] text-ink-2 p-6">Nothing posted yet.</p> : (
              <div className="grid gap-6 p-6">{s.room.map((m) => (
                <div key={m.id} className="grid gap-3">
                  <Said m={m} s={s} tz={tz} />
                  {/* replies under the post they answer, and a Reply box for each post (25 T-3) */}
                  {m.replies.length > 0 && <div className="grid gap-3 pl-[38px]" style={{ boxShadow: "inset 2px 0 0 var(--color-line)" }}>{m.replies.map((r) => <div key={r.id} className="pl-3"><Said m={r} s={s} tz={tz} small /></div>)}</div>}
                  <details className="pl-[38px] [&>summary::-webkit-details-marker]:hidden">
                    <summary className="cursor-pointer list-none w-fit text-[12.5px] font-semibold text-ink-2 hover:underline">Reply{m.replies.length ? ` · ${m.replies.length}` : ""}</summary>
                    <ActForm gate={gate} action={A.roomPostAction} submit="Reply" tone="line" follow={false} className="mt-2 grid gap-2 [&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="replyTo" value={m.id} /><Textarea name="body" aria-label={`Reply to ${m.company_name}`} placeholder="Your reply" rows={2} required maxLength={4000} /></ActForm>
                  </details>
                </div>
              ))}</div>
            )}
            <ActForm gate={gate} action={A.roomPostAction} submit="Post" tone="brand" follow={false} className="p-5 border-t border-line-2 grid gap-2"><input type="hidden" name="societyId" value={s.id} /><Textarea name="body" aria-label="Body" placeholder="Say something to the room" rows={2} required maxLength={4000} className="min-h-[72px]" /></ActForm>
          </div>
        )}
      </section>
      {s.me && (
        <section className="grid gap-3.5">
          <H sub="Open, held or delivered, and visible only inside this room.">Work scoped to this room</H>
          {s.jobs.length === 0 ? <Empty title="No open work in the room">Post a job to this room and only its members see it.</Empty> : (
            <div className="grid gap-3.5 md:grid-cols-2 items-start">{s.jobs.map((j) => (
              <JobCard key={j.id} code={j.code} title={j.title} state={j.state} field={{ id: j.field_id, name: j.field_name, hue: { solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep } }}
                price={j.price} currency={j.currency} href={`/jobs/${j.code}`} deadline={j.deadline} from={j.posted_at} note={j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"} by={`by ${j.poster_name}`} />
            ))}</div>
          )}
        </section>
      )}
    </div>
  );
}
