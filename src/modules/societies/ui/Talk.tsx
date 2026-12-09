// Inside a society: its conversation (members only, SPEC §Societies · 10, U4) as one card, each post with its replies under it and the
// box to post at its foot; and the jobs posted to the society alone (U5), one row each. 2026-12-07 (the owner: "do this page as well same
// way"): short headings with counts, each company by its mark, no line of explanation under a heading.
import { fmtDateTime, fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Textarea } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import Link from "next/link";
import { FieldMark, StateMark, Money } from "@/ui/proto";
import { IdentitySquare } from "@/ui/IdentitySquare";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { Faced } from "@/ui/FaceName";
import { H2, COUNT } from "./type";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };
type Post = Omit<SocietyRoom["room"][number], "replies">;
const RING = "rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]";

/** What one company said: its mark, its name, who wrote it and when, then the words. A company that left has no mark of its own. */
function Said({ m, tz, small = false }: { m: Post; tz: Fmt; small?: boolean }) {
  const size = small ? 28 : 36;
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `${size}px minmax(0,1fr)` }}>
      {m.handle ? <IdentitySquare handle={m.handle} size={size} /> : <span aria-hidden className="rounded-[10px] bg-sunk" style={{ width: size, height: size }} />}
      <div className="grid gap-1 min-w-0">
        <span className="flex gap-x-2 gap-y-0.5 items-baseline flex-wrap text-[13.5px]"><b className="font-semibold text-ink"><Faced face={m.face}>{m.company_name}</Faced></b>{m.person_name && <span className="text-ink-2">{m.person_name}</span>}<span className="text-[12px] text-ink-3">{fmtDateTime(m.created_at, tz)}</span></span>
        <p className={`${small ? "text-[14px]" : "text-[15px]"} leading-[1.55] text-ink whitespace-pre-wrap [overflow-wrap:anywhere]`}>{m.body}</p>
      </div>
    </div>
  );
}

export function Talk({ s, gate, tz }: { s: SocietyRoom; gate: Gate; tz: Fmt }) {
  const said = s.room.reduce((t, m) => t + 1 + m.replies.length, 0);
  return (
    <div className="grid gap-9 min-w-0">
      <section id="room" aria-labelledby="talk-h" className="grid gap-3.5 scroll-mt-20 min-w-0">
        <h2 id="talk-h" className={H2}>Conversation{s.me && said > 0 && <> <span className={COUNT}>{said}</span></>}</h2>
        {!s.me ? (
          <div className={`${RING} px-5 py-5 flex items-center gap-3`}>
            <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-sunk text-ink-2"><Icon name="lock" size={17} /></span>
            <b className="text-[14.5px] font-semibold text-ink">Members only</b>
          </div>
        ) : (
          <div className={`${RING} overflow-hidden`}>
            {s.room.length === 0 ? <p className="text-[14px] text-ink-2 px-5 py-5">No posts yet.</p> : (
              <div className="grid">{s.room.map((m) => (
                <div key={m.id} className="grid gap-3 px-5 py-4 border-b border-line">
                  <Said m={m} tz={tz} />
                  {/* replies under the post they answer, and a Reply box for each post (25 T-3) */}
                  {m.replies.length > 0 && <div className="grid gap-3 ml-[18px] pl-[30px] border-l-2 border-line">{m.replies.map((r) => <Said key={r.id} m={r} tz={tz} small />)}</div>}
                  <details className="pl-[48px] [&>summary::-webkit-details-marker]:hidden">
                    <summary className="cursor-pointer list-none w-fit text-[12.5px] font-semibold text-ink-2 hover:text-ink">Reply{m.replies.length ? ` · ${m.replies.length}` : ""}</summary>
                    <ActForm gate={gate} action={A.roomPostAction} submit="Reply" tone="line" follow={false} className="mt-2 grid gap-2 [&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="replyTo" value={m.id} /><Textarea name="body" aria-label={`Reply to ${m.company_name}`} placeholder="Your reply" rows={2} required maxLength={4000} /></ActForm>
                  </details>
                </div>
              ))}</div>
            )}
            <ActForm gate={gate} action={A.roomPostAction} submit="Post" tone="brand" follow={false} className="p-4 md:p-5 bg-[color-mix(in_srgb,var(--color-sunk)_45%,var(--color-surface))] grid gap-2"><input type="hidden" name="societyId" value={s.id} /><Textarea name="body" aria-label="Body" placeholder="Write a post" rows={2} required maxLength={4000} className="min-h-[72px] bg-surface" /></ActForm>
          </div>
        )}
      </section>
      {s.me && (
        <section aria-labelledby="jobs-h" className="grid gap-3.5 min-w-0">
          <h2 id="jobs-h" className={H2}>Jobs for members{s.jobs.length > 0 && <> <span className={COUNT}>{s.jobs.length}</span></>}</h2>
          {s.jobs.length === 0 ? <p className={`${RING} px-5 py-4 text-[14px] text-ink-2`}>No jobs yet.</p> : (
            // one list, each job by its title (no code shown), its state, who posted it, when it is due and its price
            <ul className={`${RING} overflow-hidden grid`}>{s.jobs.map((j) => (
              <li key={j.id} className="min-w-0 border-b border-line last:border-0">
                <Link href={`/jobs/${j.code}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
                  <FieldMark id={j.field_id} name={j.field_name} hue={{ solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep }} size={32} />
                  <span className="grid gap-0.5 min-w-0">
                    <span className="text-[14.5px] font-semibold text-ink truncate">{j.title}</span>
                    <span className="flex items-center gap-2 flex-wrap text-[12.5px] text-ink-2"><StateMark state={j.state} size="sm" /><span>by {j.poster_name}</span><span>· {j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</span></span>
                  </span>
                  {j.price !== null && <Money minor={j.price} currency={j.currency} size={16} weight={800} />}
                </Link>
              </li>
            ))}</ul>
          )}
        </section>
      )}
    </div>
  );
}
