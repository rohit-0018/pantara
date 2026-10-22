// One post on the Wire in the prototype's shape: who said it with their confirmed record beside the name, what they said, the
// job it carries as a card (field, state, price, deadline, offers), the counts and the acts, and the first replies under it.
// Every act the old card offered is here, under the same gate (SPEC §The feed · 1–5, 7).
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDateTime, DEFAULT_FMT } from "@/core/when";
import { Chip, FieldMark, StateMark, Money, Deplete, Clock } from "@/ui/proto";
import { Input, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import * as A from "@/app/_actions/feed";
import { Share } from "./Share";
import type { feed } from "../../queries";
import type { WireJob, ReplyPeek } from "../../wire-queries";

export type FeedPost = Awaited<ReturnType<typeof feed>>[number];

export const WIRE_HUE = { solid: "var(--color-d-sc)", room: "var(--color-d-sc-room)", deep: "var(--color-d-sc-deep)" };

/** How long ago, measured against the instant the page was served (one present for every row). */
export function ago(served: number, at: Date | string): string {
  const ms = Math.max(0, served - new Date(at).getTime());
  if (ms < 60_000) return "now";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m`;
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h`;
  return `${Math.floor(ms / 86_400_000)}d`;
}

/** The company's mark: its initials, in the field's room when the post names a field. */
export function Monogram({ name, hue, size = 38 }: { name: string; hue?: { room: string; deep: string } | null; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span aria-hidden className="grid place-items-center rounded-[12px] font-display font-[800] shrink-0" style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: hue?.room ?? "var(--color-sunk)", color: hue?.deep ?? "var(--color-ink-2)" }}>{ini}</span>;
}

const flat = "[&>div]:mt-0"; // the act's button row sits in line with the counts
// the acts under a post are small icons with their counts, a zero said by its absence (pantara1 Wire)
const ICON = "inline-flex items-center gap-1.5 min-h-8 px-2.5 rounded-full text-ink-3 font-semibold hover:bg-sunk hover:text-ink";
const ICONFORM = "[&_button]:min-h-8 [&_button]:h-8 [&_button]:px-2.5 [&_button]:gap-1.5 [&_button]:text-[12.5px] [&_button]:bg-transparent [&_button]:inline-flex [&_button]:items-center";

function Heart({ on }: { on?: boolean }) {
  return <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M8 13.5S2 10 2 6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z" /></svg>;
}

export function WirePost({ p, actor, job, replies = [], served, full = false, quiet = false, reply = false, headline = false }: {
  p: FeedPost; actor: Actor | null; job?: WireJob; replies?: ReplyPeek[]; served: number; full?: boolean; /** on a list the page says the reason once */ quiet?: boolean; /** drawn as a reply under its post */ reply?: boolean;
  /** the post's own page: its words are the page's heading */ headline?: boolean;
}) {
  const can = allowed(actor, "company.act", null);
  const gate = can.ok || !quiet ? can : { ok: false as const, why: "" };
  const pg = allowed(actor, "feed.post", null); // posting, quoting and offering: off for a restricted company (27 S-5)
  const postGate = !gate.ok ? gate : pg.ok || !quiet ? pg : { ok: false as const, why: "" };
  const mine = !!actor?.companyId && actor.companyId === p.company_id;
  const tz = actor?.settings ?? DEFAULT_FMT;
  const fieldHue = p.field_name && p.hue_room && p.hue_deep ? { room: p.hue_room, deep: p.hue_deep } : null;
  const verb = p.quote_of_id ? "quoted" : p.parent_id ? "replied" : p.job_id ? "posted a job" : null;
  const thread = `/wire/${p.parent_id ?? p.id}`;
  const more = p.reply_count - replies.length;
  const openJob = !!p.job_id && !mine && p.job_state === "open";
  return (
    <article className={`grid grid-cols-[38px_minmax(0,1fr)] gap-3 px-4 md:px-6 py-5 ${p.tombstone ? "bg-sunk" : ""}`}>
      <Link href={`/record/${p.company_handle}`} aria-label={p.company_name}><Monogram name={p.company_name} hue={fieldHue} /></Link>
      <div className="grid gap-2 min-w-0">
        <div className="grid gap-0.5">
          <div className="flex items-baseline gap-x-2 gap-y-0.5 flex-wrap text-[12.5px] text-ink-3">
            <Link className="text-[14px] font-semibold text-ink hover:underline" href={`/record/${p.company_handle}`}>{p.company_name}</Link>{p.demo && <DemoMark />}
            <span className="font-mono text-[12px]">@{p.company_handle}</span>
            {verb && <span className="font-semibold text-ink-2">{verb}</span>}
            <time dateTime={new Date(p.created_at).toISOString()} title={fmtDateTime(p.created_at, tz)} className="font-mono text-[12px]">{ago(served, p.created_at)}</time>
          </div>
          <div className="text-[12px] text-ink-3">{p.company_score !== null && <>score <b className="text-ink-2">{p.company_score}</b> · </>}<b className="text-ink-2">{p.delivered}</b> delivered{p.person_name && <> · {p.person_name}</>}</div>
        </div>

        {headline ? <Headline body={p.tombstone ? null : p.body} />
          : p.tombstone ? <p className="text-[14px] text-ink-3 italic">This post was removed.</p>
          : <p className="text-[14.5px] leading-[1.5] whitespace-pre-wrap break-words">{full ? p.body : <Link href={thread} className="hover:underline">{p.body}</Link>}</p>}

        {p.quote_of_id && (
          <div className="rounded-[20px] bg-sunk px-4 py-3 text-[13.5px]">
            {p.quote_deleted ? <span className="italic text-ink-3">quoted post removed</span> : <><Link href={`/record/${p.quote_handle}`} className="font-semibold hover:underline">{p.quote_company}</Link> <span className="text-ink-2">{p.quote_body}</span></>}
          </div>
        )}

        {p.job_code && (
          <div className="rounded-[20px] bg-paper p-4 grid gap-2 min-w-0" style={{ boxShadow: job ? `inset 4px 0 0 ${job.hue_solid}` : undefined }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="flex items-center gap-2 min-w-0">
                {job && <FieldMark id={job.field_id} hue={{ solid: job.hue_solid, room: job.hue_room, deep: job.hue_deep }} size={20} />}
                <span className="font-mono text-[12px] text-ink-2 whitespace-nowrap">{p.job_code}</span>
              </span>
              {p.job_state && <StateMark state={p.job_state} size="sm" />}
            </div>
            <Link href={`/jobs/${p.job_code}`} className="font-display font-[800] text-[16.5px] tracking-[-0.02em] leading-tight hover:underline">{p.job_title}</Link>
            <div className="flex items-baseline gap-x-3 gap-y-1 flex-wrap text-[12px] text-ink-3">
              {p.job_price !== null && <Money minor={p.job_price} currency={p.job_currency ?? "GBP"} size={15} />}
              {job && job.offers > 0 && <span><b className="text-ink-2">{job.offers}</b> offer{job.offers === 1 ? "" : "s"}</span>}
              {job && job.views > 0 && <span><b className="text-ink-2">{job.views}</b> view{job.views === 1 ? "" : "s"}</span>}
            </div>
            {job?.deadline && p.job_state && ["open", "accepted"].includes(p.job_state) && (
              <div className="grid gap-1"><Deplete from={job.accepted_at ?? job.posted_at} to={job.deadline} height={5} hue={job.hue_solid} /><span className="text-[11.5px] text-ink-3"><Clock to={job.deadline} fallback="due" /></span></div>
            )}
          </div>
        )}

        {(fieldHue || p.topic || p.edited_at) && (
          <div className="flex gap-1.5 flex-wrap">
            {fieldHue && p.field_id && <Chip href={`/wire?field=${p.field_id}`} scroll={full ? undefined : false} hue={{ solid: fieldHue.deep, ...fieldHue }} className="min-h-7 px-3 text-[12px]">{p.field_name}</Chip>}
            {p.topic && <Chip href={`/wire?topic=${p.topic}`} scroll={full ? undefined : false} className="min-h-7 px-3 text-[12px]">#{p.topic}</Chip>}
            {p.edited_at && <Chip className="min-h-7 px-3 text-[12px]">edited</Chip>}
          </div>
        )}

        {!p.tombstone && (
          <div className="flex gap-1 flex-wrap items-center text-[12.5px] -ml-2.5">
            {!p.parent_id && !full && <Link href={thread} aria-label={p.reply_count ? `${p.reply_count} repl${p.reply_count === 1 ? "y" : "ies"}` : "Reply"} className={ICON}><svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" strokeLinejoin="round" /></svg>{p.reply_count > 0 && <span>{p.reply_count}</span>}</Link>}
            {!actor?.companyId && p.like_count > 0 && <span className={ICON} aria-label={`${p.like_count} like${p.like_count === 1 ? "" : "s"}`}><Heart />{p.like_count}</span>}
            {actor?.companyId && (p.liked
              ? <ActForm gate={gate} action={A.unlikeAction} submit={`Liked · ${p.like_count}`} label={<><Heart on />{p.like_count}</>} tone="quiet" follow={false} fleeting className={`${flat} ${ICONFORM} [&_button]:text-disputed`}><input type="hidden" name="postId" value={p.id} /></ActForm>
              : <ActForm gate={gate} action={A.likeAction} submit={p.like_count ? `Like · ${p.like_count}` : "Like"} label={<><Heart />{p.like_count > 0 && p.like_count}</>} tone="quiet" follow={false} fleeting className={`${flat} ${ICONFORM} [&_button]:text-ink-3`}><input type="hidden" name="postId" value={p.id} /></ActForm>)}
            {!full && openJob && actor?.companyId && postGate.ok && <Link href={`${thread}#offer`} className={`${ICON} text-ink-2`}><svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>Offer to fill</Link>}
            {!p.parent_id && <Share path={thread} className={ICON} />}
            {p.job_code && <span className="ml-auto text-[11.5px] text-ink-3">on <span className="font-mono whitespace-nowrap">{p.job_code}</span></span>}
            {/* More sits on the row with Like, not stacked under it; opened, it takes the row below (26 V-23) */}
            {full && actor?.companyId && gate.ok && (
              <details className="group [&>summary::-webkit-details-marker]:hidden open:basis-full">
                <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-9 px-4 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 hover:bg-line"><span aria-hidden>⋯</span>More<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span></summary>
                <div className="mt-2 grid gap-3 rounded-[20px] bg-paper p-4">
                  <ActForm gate={postGate} action={A.quoteAction} submit="Quote" tone="line" className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="quoteOfId" value={p.id} /><Input name="body" aria-label="Your words on it" placeholder="Your words on it" className="py-2 flex-1 min-w-[180px]" maxLength={2000} required /></ActForm>
                  {mine && <ActForm gate={gate} action={A.editPostAction} submit="Save edit" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Edit your post" defaultValue={p.body} className="py-2 flex-1 min-w-[180px]" maxLength={2000} /></ActForm>}
                  {mine && <ActForm gate={gate} action={A.deletePostAction} submit="Delete" tone="line" className={flat} confirm={p.parent_id ? "Delete this reply? It reads as removed under the post." : "Delete this post? Its replies stay under a note that it was removed, and it takes no new ones."} /* asks first (25 T-9) */><input type="hidden" name="postId" value={p.id} /></ActForm>}
                  {!mine && <ActForm gate={gate} action={A.reportPostAction} submit="Report" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="reason" aria-label="Reason" placeholder="Why you are reporting it" className="py-2 flex-1 min-w-[140px]" required minLength={3} maxLength={1000} /* the act's cap (25 T-8) */ /></ActForm>}
                </div>
              </details>
            )}
          </div>
        )}

        {full && !p.tombstone && actor?.companyId && (
          <div className="grid gap-3 pt-1">
            {openJob && (postGate.ok || postGate.why) && <div id="offer" className="rounded-[20px] bg-held-room p-4 scroll-mt-20"><ActForm gate={postGate} action={A.offerAction} submit="Offer to fill it" tone="brand" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Your offer" placeholder="Your offer: what you would do, by when" className="py-2 flex-1 basis-full sm:basis-auto min-w-0 sm:min-w-[180px] bg-surface" maxLength={1000} required /></ActForm></div>}
            {!gate.ok && gate.why && <WhyNot why={gate.why} />}
          </div>
        )}

        {!full && !reply && replies.length > 0 && (
          <div className="grid gap-3 mt-1 pl-4" style={{ boxShadow: "inset 2px 0 0 var(--color-line)" }}>
            {replies.map((r) => (
              <div key={r.id} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2.5">
                <Monogram name={r.company_name} size={22} />
                <div className="grid gap-0.5 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap text-[12px] text-ink-3"><Link href={`/record/${r.company_handle}`} className="font-semibold text-ink text-[12.5px] hover:underline">{r.company_name}</Link><span className="font-mono">{ago(served, r.created_at)}</span></div>
                  <p className="text-[13.5px] text-ink-2 whitespace-pre-wrap break-words">{r.body}</p>
                </div>
              </div>
            ))}
            {more > 0 && <Link href={thread} className="text-[12.5px] font-semibold text-ink-2 hover:underline pl-[32px]">The other {more} repl{more === 1 ? "y" : "ies"}</Link>}
          </div>
        )}
      </div>
    </article>
  );
}

/** A post's words as its page's heading: the first sentence large, the rest under it, so nothing is said twice. */
function Headline({ body }: { body: string | null }) {
  if (body === null) return <h1 className="font-display font-[800] text-[22px] tracking-[-0.03em] text-ink-3">This post was removed.</h1>;
  // only a short first sentence is the heading; a long one read as a wall of headline (26 V-23)
  const m = /^([\s\S]{1,90}?[.!?])(\s+[\s\S]*)?$/.exec(body.trim());
  if (!m && body.trim().length > 90) return <div className="grid gap-2"><h1 className="sr-only">A post on the Wire</h1><p className="text-[17px] leading-[1.55] whitespace-pre-wrap break-words">{body.trim()}</p></div>;
  const head = m ? m[1]! : body.trim();
  const rest = m ? (m[2] ?? "").trim() : "";
  return (
    <div className="grid gap-2">
      <h1 className="font-display font-[800] tracking-[-0.03em] leading-[1.12] text-[22px] md:text-[26px] whitespace-pre-wrap [overflow-wrap:anywhere]">{head}</h1>
      {rest && <p className="text-[15px] leading-[1.55] whitespace-pre-wrap break-words">{rest}</p>}
    </div>
  );
}

/** A day on the feed: the name flush left, how many posts it holds on the right; today in the Wire's hue. */
export function DayRule({ label, n, first }: { label: string; n: number; first?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 px-4 md:px-6 ${first ? "pt-5 pb-1" : "pt-7 pb-1"}`}>
      <span className="text-[11px] font-bold uppercase tracking-[0.17em]" style={{ color: label === "Today" ? WIRE_HUE.deep : "var(--color-ink-3)" }}>{label}</span>
      <span className="text-[11px] text-ink-3">{n} post{n === 1 ? "" : "s"}</span>
    </div>
  );
}
