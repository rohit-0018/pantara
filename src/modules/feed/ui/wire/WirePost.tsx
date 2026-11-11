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
import { Faced } from "@/ui/FaceName";
import { WhyNot } from "@/ui/WhyNot";
import * as A from "@/app/_actions/feed";
import { Share } from "./Share";
import { ActRow, ActToggle, ActPanel } from "./Acts";
import "./wire-depth.css";
import type { feed } from "../../queries";
import type { WireJob, ReplyPeek } from "../../wire-queries";
import { themed } from "@/ui/themed";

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
const ICON = "wire-act inline-flex items-center gap-1.5 min-h-8 px-2.5 rounded-full text-ink-3 font-semibold hover:bg-sunk hover:text-ink";
const ICONFORM = "wire-like [&_button]:min-h-8 [&_button]:h-8 [&_button]:px-2.5 [&_button]:gap-1.5 [&_button]:text-[12.5px] [&_button]:bg-transparent [&_button]:inline-flex [&_button]:items-center";

const REPLY_ICON = <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" strokeLinejoin="round" /></svg>;
const QUOTE_ICON = <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 5h4.5v4c0 1.6-1 2.8-2.6 3.4M9.5 5H14v4c0 1.6-1 2.8-2.6 3.4" /></svg>;
const BOX = "w-full min-h-11 max-h-48 rounded-[16px] bg-surface px-4 py-2.5 text-[14px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand resize-y";

/** A long post on the list: the first paragraph, and the rest folded under it (pantara1 · "The rest of it"). */
export function foldBody(body: string): { head: string; rest: string | null } {
  const t = body.trim();
  if (t.length <= 320) return { head: t, rest: null };
  const paras = t.split(/\n\s*\n/);
  let head = paras[0]!;
  let rest = paras.slice(1).join("\n\n");
  if (head.length > 320) { const cut = head.lastIndexOf(" ", 280); const at = cut > 120 ? cut : 280; rest = `${head.slice(at).trim()}${rest ? `\n\n${rest}` : ""}`; head = `${head.slice(0, at).trim()}…`; }
  return rest.trim() ? { head, rest: rest.trim() } : { head: t, rest: null };
}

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
  const fieldHue = p.field_name && p.hue_room && p.hue_deep ? { room: themed(p.hue_room), deep: themed(p.hue_deep) } : null;
  const verb = p.quote_of_id ? "quoted" : p.parent_id ? "replied" : p.job_id ? "posted a job" : null;
  const thread = `/wire/${p.parent_id ?? p.id}`;
  const more = p.reply_count - replies.length;
  const openJob = !!p.job_id && !mine && p.job_state === "open";
  const inline = !full && !reply && !!actor?.companyId && postGate.ok; // the list's acts open in place
  return (
    <article className={`grid grid-cols-[38px_minmax(0,1fr)] gap-3 px-4 md:px-6 py-5 transition-colors ${p.tombstone ? "bg-sunk" : "hover:bg-paper/70"}`}>
      <div className="flex flex-col items-center gap-2 min-h-0">
        <Link href={`/record/${p.company_handle}`} aria-label={p.company_name}><Monogram name={p.company_name} hue={fieldHue} /></Link>
        {/* the thread's line runs down from the poster to the replies under the post */}
        {!full && !reply && replies.length > 0 && <span aria-hidden className="w-0.5 flex-1 min-h-2 rounded-full bg-line-2" />}
      </div>
      <div className="grid gap-2 min-w-0">
        <div className="grid gap-0.5">
          <div className="flex items-baseline gap-x-2 gap-y-0.5 flex-wrap text-[12.5px] text-ink-3">
            <Link className="text-[15px] font-[800] tracking-[-0.01em] text-ink hover:underline" href={`/record/${p.company_handle}`}><Faced face={p.company_face}>{p.company_name}</Faced></Link>{p.demo && <DemoMark />}
            <span className="font-mono text-[12px]">@{p.company_handle}</span>
            {verb && <span className="font-semibold text-ink-2">{verb}</span>}
            <time dateTime={new Date(p.created_at).toISOString()} title={fmtDateTime(p.created_at, tz)} className="font-mono text-[12px]">{ago(served, p.created_at)}</time>
          </div>
          <div className="text-[12px] text-ink-3">{p.company_score !== null && <>score <b className="text-ink-2">{p.company_score}</b> · </>}<b className="text-ink-2">{p.delivered}</b> delivered{p.person_name && <> · {p.person_name}</>}</div>
        </div>

        {headline ? <Headline body={p.tombstone ? null : p.body} />
          : p.tombstone ? <p className="text-[14px] text-ink-3 italic">This post was removed.</p>
          : full ? <p className="text-[14.5px] leading-[1.5] whitespace-pre-wrap break-words">{p.body}</p>
          : <Folded body={p.body} href={thread} />}

        {p.quote_of_id && (
          <div className="rounded-[20px] bg-sunk px-4 py-3 text-[13.5px]">
            {p.quote_deleted ? <span className="italic text-ink-3">quoted post removed</span> : p.quote_hidden ? <span className="italic text-ink-3">a post that is not public</span> : <><Link href={`/record/${p.quote_handle}`} className="font-semibold hover:underline"><Faced face={p.quote_face}>{p.quote_company}</Faced></Link> <span className="text-ink-2">{p.quote_body}</span></>}
          </div>
        )}

        {p.job_code && (
          <div className="rounded-[20px] bg-paper p-4 grid gap-2 min-w-0" style={{ boxShadow: job ? `inset 5px 0 0 ${job.hue_solid}, var(--lift-1)` : "var(--lift-1)" }}>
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
          <ActRow>
          <div className="flex gap-1 flex-wrap items-center text-[12.5px] -ml-2.5">
            {/* on the list a reply, a quote and an offer open in place under the row; on the post's own page they are its forms */}
            {!p.parent_id && !full && (inline
              ? <ActToggle id={`${p.id}-reply`} label={p.reply_count ? `${p.reply_count} repl${p.reply_count === 1 ? "y" : "ies"}: reply` : "Reply"} className={ICON}>{REPLY_ICON}{p.reply_count > 0 && <span>{p.reply_count}</span>}</ActToggle>
              : <Link href={thread} aria-label={p.reply_count ? `${p.reply_count} repl${p.reply_count === 1 ? "y" : "ies"}` : "Reply"} className={ICON}>{REPLY_ICON}{p.reply_count > 0 && <span>{p.reply_count}</span>}</Link>)}
            {!actor?.companyId && p.like_count > 0 && <span className={ICON} aria-label={`${p.like_count} like${p.like_count === 1 ? "" : "s"}`}><Heart />{p.like_count}</span>}
            {actor?.companyId && (p.liked
              ? <ActForm gate={gate} action={A.unlikeAction} submit={`Liked · ${p.like_count}`} label={<><Heart on />{p.like_count}</>} tone="quiet" follow={false} fleeting className={`${flat} ${ICONFORM} [&_button]:text-disputed`}><input type="hidden" name="postId" value={p.id} /></ActForm>
              : <ActForm gate={gate} action={A.likeAction} submit={p.like_count ? `Like · ${p.like_count}` : "Like"} label={<><Heart />{p.like_count > 0 && p.like_count}</>} tone="quiet" follow={false} fleeting className={`${flat} ${ICONFORM} [&_button]:text-ink-3`}><input type="hidden" name="postId" value={p.id} /></ActForm>)}
            {inline && !p.parent_id && <ActToggle id={`${p.id}-quote`} label="Quote" className={ICON}>{QUOTE_ICON}</ActToggle>}
            {inline && openJob && <ActToggle id={`${p.id}-offer`} label="Offer to fill" className={`${ICON} text-ink-2`}><svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>Offer to fill</ActToggle>}
            {!p.parent_id && <Share path={thread} className={ICON} />}
            {p.job_code && <Link href={`/jobs/${p.job_code}`} className="ml-auto text-[11.5px] text-ink-3 hover:underline">{job && job.views > 0 && <><b className="text-ink-2">{job.views}</b> view{job.views === 1 ? "" : "s"} </>}on <span className="font-mono whitespace-nowrap">{p.job_code}</span></Link>}
            {/* More sits on the row with Like, not stacked under it; opened, it takes the row below (26 V-23) */}
            {full && actor?.companyId && gate.ok && (
              <details className="group [&>summary::-webkit-details-marker]:hidden open:basis-full">
                <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full bg-sunk text-[12.5px] font-semibold text-ink-2 hover:bg-line"><span aria-hidden>⋯</span>More<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span></summary>
                <div className="mt-2 grid gap-3 rounded-[20px] bg-paper p-4">
                  <ActForm gate={postGate} action={A.quoteAction} submit="Quote" tone="line" className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="quoteOfId" value={p.id} /><Input name="body" aria-label="Your words on it" placeholder="Your words on it" className="py-2 flex-1 min-w-[180px]" maxLength={2000} required /></ActForm>
                  {mine && <ActForm gate={gate} action={A.editPostAction} submit="Save edit" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Edit your post" defaultValue={p.body} className="py-2 flex-1 min-w-[180px]" maxLength={2000} /></ActForm>}
                  {mine && <ActForm gate={gate} action={A.deletePostAction} submit="Delete" tone="line" className={flat} confirm={p.parent_id ? "Delete this reply? It reads as removed under the post." : "Delete this post? Its replies stay under a note that it was removed, and it takes no new ones."} /* asks first (25 T-9) */><input type="hidden" name="postId" value={p.id} /></ActForm>}
                  {!mine && <ActForm gate={gate} action={A.reportPostAction} submit="Report" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="reason" aria-label="Reason" placeholder="Why you are reporting it" className="py-2 flex-1 min-w-[140px]" required minLength={3} maxLength={1000} /* the act's cap (25 T-8) */ /></ActForm>}
                </div>
              </details>
            )}
          </div>
          {inline && !p.parent_id && <ActPanel id={`${p.id}-reply`}>
            <ActForm gate={postGate} action={A.replyAction} submit="Reply" tone="dark" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-start [&>div]:mt-0 [&>div]:max-w-[240px]"><input type="hidden" name="parentId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your reply</span><textarea name="body" rows={1} required maxLength={2000} placeholder="Reply to this" className={BOX} /></label></ActForm>
            <p className="text-[12px] text-ink-3">It goes under this post, for everybody who can read it. <Link href={thread} className="font-semibold text-ink-2 hover:underline">Open the thread</Link></p>
          </ActPanel>}
          {inline && !p.parent_id && <ActPanel id={`${p.id}-quote`}>
            <p className="rounded-[14px] bg-surface px-3.5 py-2.5 text-[13px] text-ink-2 line-clamp-2"><b className="font-semibold text-ink"><Faced face={p.company_face}>{p.company_name}</Faced></b> {p.body}</p>
            <ActForm gate={postGate} action={A.quoteAction} submit="Quote it" tone="dark" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-start [&>div]:mt-0 [&>div]:max-w-[240px]"><input type="hidden" name="quoteOfId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your words on it</span><textarea name="body" rows={1} required maxLength={2000} placeholder="Say what you want to add; this post goes with it" className={BOX} /></label></ActForm>
          </ActPanel>}
          {inline && openJob && <ActPanel id={`${p.id}-offer`}>
            <ActForm gate={postGate} action={A.offerAction} submit="Send the offer" tone="brand" follow={false} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-start [&>div]:mt-0 [&>div]:max-w-[240px]"><input type="hidden" name="postId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your offer</span><textarea name="body" rows={1} required maxLength={1000} placeholder="What you would do, and by when" className={BOX} /></label></ActForm>
            <p className="text-[12px] text-ink-3">It reaches {p.company_name} as a request on {p.job_code}; they take it or they do not.</p>
          </ActPanel>}
          </ActRow>
        )}

        {full && !p.tombstone && actor?.companyId && (
          <div className="grid gap-3 pt-1">
            {openJob && (postGate.ok || postGate.why) && <div id="offer" className="rounded-[20px] bg-held-room p-4 scroll-mt-20"><ActForm gate={postGate} action={A.offerAction} submit="Offer to fill it" tone="brand" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Your offer" placeholder="Your offer: what you would do, by when" className="py-2 flex-1 basis-full sm:basis-auto min-w-0 sm:min-w-[180px] bg-surface" maxLength={1000} required /></ActForm></div>}
            {!gate.ok && gate.why && <WhyNot why={gate.why} />}
          </div>
        )}

        {!full && !reply && replies.length > 0 && (
          <div className="grid gap-3 mt-1">{/* the thread's line is the one under the poster's mark */}
            {replies.map((r) => (
              <div key={r.id} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2.5">
                <Monogram name={r.company_name} size={22} />
                <div className="grid gap-0.5 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap text-[12px] text-ink-3"><Link href={`/record/${r.company_handle}`} className="font-semibold text-ink text-[12.5px] hover:underline"><Faced face={r.company_face}>{r.company_name}</Faced></Link><span className="font-mono">{ago(served, r.created_at)}</span></div>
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

/** The first paragraph of a long post, the rest under "The rest of it"; the words open the thread. */
function Folded({ body, href }: { body: string; href: string }) {
  const { head, rest } = foldBody(body);
  const para = "text-[14.5px] leading-[1.5] whitespace-pre-wrap break-words";
  if (!rest) return <p className={para}><Link href={href} className="hover:underline">{body}</Link></p>;
  return (
    <div className="grid gap-1.5">
      <p className={para}><Link href={href} className="hover:underline">{head}</Link></p>
      <details className="group [&>summary::-webkit-details-marker]:hidden">
        <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-2 hover:text-ink"><span aria-hidden className="text-[10px] transition-transform group-open:rotate-90">▸</span><span className="group-open:hidden">The rest of it</span><span className="hidden group-open:inline">Less</span></summary>
        <p className="mt-1.5 pl-3 text-[14px] leading-[1.55] text-ink-2 whitespace-pre-wrap break-words" style={{ boxShadow: "inset 1px 0 0 var(--color-line)" }}>{rest}</p>
      </details>
    </div>
  );
}
