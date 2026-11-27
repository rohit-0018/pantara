// One post on the Wire, drawn as a row of X's timeline: the round mark on the left; to its right the name, its badges, the handle and
// how long ago on one line with More at the far end, the confirmed record under it, the words, what the post carries (a quote, a job) in a
// hairline frame, and the acts spread under it, each tinting in its own colour. On its own page the post is drawn larger, as X's does.
// Every act the old card offered is here, under the same gate (SPEC §The feed · 1–5, 7).
// Not every row is the same grey row (client call 2026-11-26, 35:22: "different box sizes, different interactions, different colours ...
// we did it on the market"): a post that carries a job carries it as a face in the job's field colours, which lifts under the pointer; a
// post that names a field wears that field's rule down its left and a breath of its colour, which deepen under the pointer; a quote sits
// in a filled box with the quote's green rule. The line under the name reads in the darker grey, its figures in ink.
import Link from "next/link";
import { Fragment } from "react";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate, fmtDateTime, DEFAULT_FMT } from "@/core/when";
import { Chip, FieldMark, StateMark, Money, Deplete, Clock } from "@/ui/proto";
import { Input, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { Faced } from "@/ui/FaceName";
import { WhyNot } from "@/ui/WhyNot";
import * as A from "@/app/_actions/feed";
import { Share } from "./Share";
import { ActRow, ActToggle, ActPanel } from "./Acts";
import { Monogram } from "./Monogram";
import { AuthorPeek } from "./AuthorPeek";
import { BadgeMarks } from "./Badges";
import { RowNav } from "./RowNav";
import { More } from "./More";
import { Rich, Folded, Headline, PARA } from "./PostText";
import "./wire-depth.css";
import type { feed } from "../../queries";
import type { WireJob, ReplyPeek } from "../../wire-queries";

export type FeedPost = Awaited<ReturnType<typeof feed>>[number];

export const WIRE_HUE = { solid: "var(--color-d-sc)", room: "var(--color-d-sc-room)", deep: "var(--color-d-sc-deep)" };

type Tz = { timezone: string; dateFormat: string };

/** How long ago, against the instant the page was served: 5m, 15h, 3d; after a week the date, without the year while it is this one. */
export function ago(served: number, at: Date | string, tz: Tz = DEFAULT_FMT): string {
  const ms = Math.max(0, served - new Date(at).getTime());
  if (ms < 60_000) return "now";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m`;
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h`;
  if (ms < 7 * 86_400_000) return `${Math.floor(ms / 86_400_000)}d`;
  const full = fmtDate(at, tz); // a member who chose a numeric format reads that one, year and all
  if (tz.dateFormat !== DEFAULT_FMT.dateFormat) return full;
  const year = (d: number | Date | string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz.timezone, year: "numeric" }).format(new Date(d));
  return year(at) === year(served) ? full.replace(/\s\d{4}$/, "") : full;
}

export { Monogram }; // the Composer and the flank wear the same mark

const SVG = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const REPLY_ICON = <svg {...SVG}><path d="M12 4.5c4.7 0 8.5 3.2 8.5 7.2s-3.8 7.2-8.5 7.2c-1 0-2-.1-2.9-.4L5 20l1.2-3.5c-1.6-1.3-2.7-3-2.7-4.8 0-4 3.8-7.2 8.5-7.2z" /></svg>;
const QUOTE_ICON = <svg {...SVG}><path d="M4.5 8.5 7.5 5.5l3 3M7.5 6v9.5A2.5 2.5 0 0 0 10 18h3.5M19.5 15.5l-3 3-3-3M16.5 18V8.5A2.5 2.5 0 0 0 14 6h-3.5" /></svg>;
const VIEWS_ICON = <svg {...SVG}><path d="M5 20v-5.5M10 20V9M15 20V4.5M20 20v-8" /></svg>;
const OFFER_ICON = <svg {...SVG}><circle cx="12" cy="12" r="8.5" /><path d="M12 8.5v7M8.5 12h7" /></svg>;
const JOB_ICON = <svg {...SVG} width={14} height={14}><rect x="3.5" y="7.5" width="17" height="12" rx="2.5" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" /></svg>;
const MORE_ICON = <svg {...SVG}><circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" /></svg>;
const small = (icon: React.ReactElement<React.SVGProps<SVGSVGElement>>) => <svg {...SVG} width={14} height={14}>{icon.props.children}</svg>;

function Heart({ on }: { on?: boolean }) {
  return <svg {...SVG} fill={on ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z" /></svg>;
}
const likeFace = (n: number, on: boolean) => <><span className="wa-i"><Heart on={on} /></span>{n > 0 && <span className="wa-n">{n}</span>}</>;

const BOX ="block w-full min-h-10 max-h-48 bg-transparent py-2 text-[15px] leading-5 text-ink placeholder:text-ink-3 outline-none resize-none";

/** The face a carried job wears: its field's colours as the Market's default card picture draws them (a light from the top left into the
 *  field's deep), with a dark fade at the foot so the white title and price read on any field. White inks the face in both themes. */
const FACE_FOOT = "linear-gradient(180deg, rgba(5,3,12,0) 30%, rgba(5,3,12,.58) 100%)";
export function jobFace(j: Pick<WireJob, "hue_solid" | "hue_deep"> | undefined): React.CSSProperties {
  const ground = j ? `radial-gradient(140% 125% at 0% 0%, color-mix(in srgb, ${j.hue_solid} 78%, white) 0%, ${j.hue_solid} 30%, ${j.hue_deep} 70%, #120a1f 100%)`
    : "linear-gradient(160deg, #4a3a66 0%, #1d1330 70%, #120a1f 100%)";
  return { backgroundImage: `${FACE_FOOT}, ${ground}`, "--jh": j?.hue_solid ?? "var(--color-brand)", "--room-ink-3": "rgba(255,255,255,.82)", "--room-line": "rgba(255,255,255,.24)" } as React.CSSProperties;
}
// a panel's form: the words, then its one button at the right, which stays greyed until there are words (wire-depth.css)
const PANEL_FORM = "wire-compose grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 items-end min-w-0 [&>div:last-child]:mt-0 [&>div:last-child]:max-w-[240px] [&>div:last-child]:justify-end";
const MENU_FORM = "grid gap-2 [&>div:last-child]:mt-0";

export function WirePost({ p, actor, job, replies = [], served, full = false, quiet = false, reply = false, headline = false }: {
  p: FeedPost; actor: Actor | null; job?: WireJob; replies?: ReplyPeek[]; served: number; full?: boolean; /** on a list the page says the reason once */ quiet?: boolean; /** drawn as a reply under its post */ reply?: boolean;
  /** the post's own page: its words are the page's heading */ headline?: boolean;
}) {
  const can = allowed(actor, "company.act", null);
  const gate = can.ok || !quiet ? can : { ok: false as const, why: "" };
  const pg = allowed(actor, "feed.post", null); // posting, quoting and offering: off for a restricted company (27 S-5)
  const postGate = !gate.ok ? gate : pg.ok || !quiet ? pg : { ok: false as const, why: "" };
  const member = !!actor?.companyId;
  const mine = member && actor!.companyId === p.company_id;
  const tz = actor?.settings ?? DEFAULT_FMT;
  const fieldHue = p.field_name && p.hue_room && p.hue_deep ? { room: p.hue_room, deep: p.hue_deep } : null;
  const thread = `/wire/${p.parent_id ?? p.id}`;
  const more = p.reply_count - replies.length;
  const openJob = !!p.job_id && !mine && p.job_state === "open";
  const focal = full && !reply; // the post's own page: drawn larger, as X draws the post you opened
  const top = !p.parent_id; // a post, not a reply: it takes replies, quotes and a share
  const canPost = member && postGate.ok;
  const inline = !full && !reply && canPost; // the list's acts open in place under the row
  const peeks = !full && !reply && replies.length > 0;
  // what the row is, said above it as X says "reposted": a quote, a reply on the list, a post that carries a job
  const context = p.quote_of_id ? { icon: small(QUOTE_ICON), say: "Quoted a post" } : p.parent_id && !reply ? { icon: small(REPLY_ICON), say: "Replied" } : p.job_id ? { icon: JOB_ICON, say: "Posted a job" } : null;
  const replyName = p.reply_count ? `${p.reply_count} repl${p.reply_count === 1 ? "y" : "ies"}` : "Reply";

  const name = (
    // the name, its badges right after it, then the handle: resting on the name draws a line under it and opens its peek
    <AuthorPeek a={{ name: p.company_name, handle: p.company_handle, face: p.company_face, badges: p.badges, score: p.company_score, delivered: p.delivered, demo: p.demo }}>
      <Link className="wire-namelink block truncate min-w-0 font-bold text-ink" href={`/record/${p.company_handle}`}><Faced face={p.company_face}><span className="wire-name">{p.company_name}</span></Faced></Link>
    </AuthorPeek>
  );
  const time = <time dateTime={new Date(p.created_at).toISOString()} title={fmtDateTime(p.created_at, tz)}>{ago(served, p.created_at, tz)}</time>;
  // the confirmed record beside the name (the Wire's promise: "each with its confirmed record beside its name")
  const record = <>{p.company_score !== null && <>Score <b className="font-semibold text-ink tabular-nums">{p.company_score}</b> · </>}<b className="font-semibold text-ink tabular-nums">{p.delivered}</b> delivered{p.person_name && <> · {p.person_name}</>}{p.edited_at && <> · edited</>}</>;
  const avatar = <Link href={`/record/${p.company_handle}`} aria-label={p.company_name} className="rounded-full transition-[filter] hover:brightness-95"><Monogram name={p.company_name} hue={fieldHue} size={40} /></Link>;

  // More, at the far end of the header as X's "…": edit and delete your own post, report somebody else's
  const menu = member && gate.ok && !p.tombstone ? (
    <More icon={MORE_ICON}>
      {mine && <ActForm gate={gate} action={A.editPostAction} submit="Save edit" tone="line" follow={false} className={MENU_FORM}><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Edit your post" defaultValue={p.body} className="py-2" maxLength={2000} /></ActForm>}
      {mine && <ActForm gate={gate} action={A.deletePostAction} submit="Delete" tone="line" className="[&>div]:mt-0" confirm={p.parent_id ? "Delete this reply? It reads as removed under the post." : "Delete this post? Its replies stay under a note that it was removed, and it takes no new ones."} /* asks first (25 T-9) */><input type="hidden" name="postId" value={p.id} /></ActForm>}
      {!mine && <ActForm gate={gate} action={A.reportPostAction} submit="Report" tone="line" follow={false} className={MENU_FORM}><input type="hidden" name="postId" value={p.id} /><Input name="reason" aria-label="Reason" placeholder="Why you are reporting it" className="py-2" required minLength={3} maxLength={1000} /* the act's cap (25 T-8) */ /></ActForm>}
    </More>
  ) : null;

  const body = headline ? <Headline body={p.tombstone ? null : p.body} />
    : p.tombstone ? <p className="mt-1 rounded-[16px] border border-line px-3 py-2.5 text-[15px] text-ink-3 italic">This post was removed.</p>
    : full ? <p className={`${PARA} ${focal ? "mt-3 text-[17px] leading-6" : ""}`}><Rich text={p.body} /></p>
    : <Folded body={p.body} />;

  const carried = (
    <>
      {p.quote_of_id && (
        // a quote is its own shape: a filled box with the quote act's green rule down its left
        <div className="wire-quote mt-2.5 rounded-[16px] bg-sunk px-3 py-2.5 text-[15px] leading-5 min-w-0">
          {p.quote_deleted ? <span className="italic text-ink-3">The quoted post was removed.</span> : p.quote_hidden ? <span className="italic text-ink-3">This quotes a post that is not public.</span> : (
            <>
              <span className="flex items-center gap-1.5 min-w-0">
                <Monogram name={p.quote_company ?? ""} size={20} />
                <Link href={`/record/${p.quote_handle}`} className="font-bold truncate hover:underline"><Faced face={p.quote_face}>{p.quote_company}</Faced></Link>
                <span className="text-ink-3 truncate">@{p.quote_handle}</span>
              </span>
              <Link href={`/wire/${p.quote_of_id}`} className="mt-1 block whitespace-pre-wrap break-words line-clamp-4 text-ink">{p.quote_body}</Link>
            </>
          )}
        </div>
      )}
      {p.job_code && (
        // the job the post carries as a face in its field's colours, as the Market draws a job: the field and the state at its head, the
        // title and the price at its foot with the offers and the time left; the whole face opens the job and lifts under the pointer
        <Link href={`/jobs/${p.job_code}`} data-face={job ? job.field_id : "none"} className="wire-jobface mt-2.5 grid gap-6 rounded-[18px] p-3.5 min-w-0 overflow-hidden text-white" style={jobFace(job)}>
          <span className="flex items-center justify-between gap-2 min-w-0">
            <span className="inline-flex items-center gap-2 h-[28px] min-w-0 rounded-[10px] pl-1 pr-2.5 text-[12px] font-semibold backdrop-blur-md" style={{ background: "rgba(10,6,20,.4)" }}>
              {job ? <><FieldMark id={job.field_id} hue={{ solid: job.hue_solid, room: job.hue_room, deep: job.hue_deep }} size={20} /><span className="truncate">{job.field_name}</span></> : <span className="pl-1.5">A job</span>}
            </span>
            {p.job_state && <StateMark state={p.job_state} size="sm" className="shrink-0" />}
          </span>
          <span className="grid gap-1.5 min-w-0">
            <span className="font-display font-[800] text-[19px] tracking-[-0.025em] leading-[1.1] [text-wrap:balance] [overflow-wrap:anywhere]">{p.job_title}</span>
            <span className="flex items-baseline gap-x-3 gap-y-1 flex-wrap text-[13px] text-white/85">
              {p.job_price !== null && <Money minor={p.job_price} currency={p.job_currency ?? "GBP"} size={18} weight={800} tone="#fff" className="font-display" />}
              {job && job.offers > 0 && <span><b className="text-white">{job.offers}</b> offer{job.offers === 1 ? "" : "s"}</span>}
              {job?.deadline && p.job_state && ["open", "accepted"].includes(p.job_state) && <span className="ml-auto font-semibold text-white"><Clock to={job.deadline} fallback="due" /></span>}
            </span>
            {job?.deadline && p.job_state && ["open", "accepted"].includes(p.job_state) && <Deplete from={job.accepted_at ?? job.posted_at} to={job.deadline} height={4} hue="#fff" />}
          </span>
        </Link>
      )}
      {(p.topic || (fieldHue && p.field_id)) && (
        <div className="mt-2 flex items-center gap-2 flex-wrap text-[15px] leading-5">
          {p.topic && <Link href={`/wire?topic=${p.topic}`} className="text-brand-ink hover:underline">#{p.topic}</Link>}
          {fieldHue && p.field_id && <Chip href={`/wire?field=${p.field_id}`} hue={{ solid: fieldHue.deep, ...fieldHue }} className="min-h-6 px-2.5 text-[12px]">{p.field_name}</Chip>}
        </div>
      )}
    </>
  );

  // the acts: reply, quote, like and the job's views spread across the row, the offer and the share at its end (X's grammar)
  const replyAct = !top ? null
    : inline ? <ActToggle id={`${p.id}-reply`} label={p.reply_count ? `${replyName}: reply` : "Reply"} className="wa wa-reply"><span className="wa-i">{REPLY_ICON}</span>{p.reply_count > 0 && <span className="wa-n">{p.reply_count}</span>}</ActToggle>
    : focal && !(canPost && !p.tombstone) ? <span className="wa wa-reply"><span className="wa-i">{REPLY_ICON}</span>{p.reply_count > 0 && <span className="wa-n">{p.reply_count}<span className="sr-only"> repl{p.reply_count === 1 ? "y" : "ies"}</span></span>}</span>
    : <Link href={focal ? "#reply" : thread} aria-label={replyName} className="wa wa-reply"><span className="wa-i">{REPLY_ICON}</span>{p.reply_count > 0 && <span className="wa-n">{p.reply_count}</span>}</Link>;
  const quoteAct = top && (inline || (focal && canPost)) ? <ActToggle id={`${p.id}-quote`} label="Quote" className="wa wa-quote"><span className="wa-i">{QUOTE_ICON}</span></ActToggle> : null;
  const likeAct = member
    ? p.liked
      ? <ActForm gate={gate} action={A.unlikeAction} submit={`Liked · ${p.like_count}`} label={likeFace(p.like_count, true)} tone="quiet" follow={false} silent className="wl wl-on"><input type="hidden" name="postId" value={p.id} /></ActForm>
      : <ActForm gate={gate} action={A.likeAction} submit={p.like_count ? `Like · ${p.like_count}` : "Like"} label={likeFace(p.like_count, false)} tone="quiet" follow={false} silent className="wl"><input type="hidden" name="postId" value={p.id} /></ActForm>
    : <span className="wa wa-like">{likeFace(p.like_count, false)}{p.like_count > 0 && <span className="sr-only"> like{p.like_count === 1 ? "" : "s"}</span>}</span>;
  const viewsAct = p.job_code ? <Link href={`/jobs/${p.job_code}`} aria-label={job && job.views > 0 ? `Open the job, ${job.views} view${job.views === 1 ? "" : "s"}` : "Open the job"} title="Open the job" className="wa wa-views"><span className="wa-i">{VIEWS_ICON}</span>{job && job.views > 0 && <span className="wa-n">{job.views}</span>}</Link> : null;
  const offerAct = inline && openJob ? <ActToggle id={`${p.id}-offer`} label="Offer to fill" className="wa wa-offer"><span className="wa-i">{OFFER_ICON}</span><span className="wa-n max-sm:sr-only">Offer</span></ActToggle> : null;
  const shareAct = top ? <Share path={thread} className="wa wa-share" /> : null;

  const acts = !p.tombstone && (
    <ActRow>
      {focal
        ? <div className="mt-3 flex items-center justify-around border-t border-line py-1">{replyAct}{quoteAct}{likeAct}{viewsAct}{shareAct}</div>
        : <div className="wire-bar flex items-center -ml-2 mt-0.5">
          {top ? <><div className="wire-slot">{replyAct}</div><div className="wire-slot">{quoteAct}</div><div className="wire-slot">{likeAct}</div><div className="wire-slot">{viewsAct}</div><div className="flex items-center shrink-0">{offerAct}{shareAct}</div></> : likeAct}
        </div>}
      {inline && <ActPanel id={`${p.id}-reply`}>
        <ActForm gate={postGate} action={A.replyAction} submit="Reply" tone="brand" className={PANEL_FORM}><input type="hidden" name="parentId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your reply</span><textarea name="body" rows={1} required maxLength={2000} placeholder="Post your reply" className={BOX} /></label></ActForm>
        <Link href={thread} className="justify-self-start text-[12.5px] font-semibold text-ink-2 hover:underline">Open the thread</Link>
      </ActPanel>}
      {(inline || (focal && canPost)) && top && <ActPanel id={`${p.id}-quote`}>
        <p className="rounded-[12px] border border-line px-3 py-2 text-[13px] text-ink-2 line-clamp-2"><b className="font-semibold text-ink"><Faced face={p.company_face}>{p.company_name}</Faced></b> {p.body}</p>
        {/* on the post's own page an input, not a box: the page's one box is its reply */}
        {focal
          ? <ActForm gate={postGate} action={A.quoteAction} submit="Quote it" tone="brand" className={PANEL_FORM}><input type="hidden" name="quoteOfId" value={p.id} /><Input name="body" aria-label="Your words on it" placeholder="Say what you want to add; this post goes with it" className="py-2" maxLength={2000} required /></ActForm>
          : <ActForm gate={postGate} action={A.quoteAction} submit="Quote it" tone="brand" className={PANEL_FORM}><input type="hidden" name="quoteOfId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your words on it</span><textarea name="body" rows={1} required maxLength={2000} placeholder="Say what you want to add; this post goes with it" className={BOX} /></label></ActForm>}
      </ActPanel>}
      {inline && openJob && <ActPanel id={`${p.id}-offer`}>
        <ActForm gate={postGate} action={A.offerAction} submit="Send the offer" tone="brand" follow={false} className={PANEL_FORM}><input type="hidden" name="postId" value={p.id} /><label className="min-w-0"><span className="sr-only">Your offer</span><textarea name="body" rows={1} required maxLength={1000} placeholder="What you would do, and by when" className={BOX} /></label></ActForm>
        <p className="text-[12.5px] text-ink-2">Goes to {p.company_name} as a request on this job.</p>
      </ActPanel>}
    </ActRow>
  );

  if (focal) return (
    <article className="wire-row px-4 pt-3 border-b border-line">
      {context && <p className="flex items-center gap-2 pl-7 pb-2 text-[13px] font-semibold text-ink-2"><span aria-hidden className="shrink-0">{context.icon}</span>{context.say}</p>}
      <div className="flex items-start gap-3">
        {avatar}
        <div className="grid min-w-0 flex-1 text-[15px] leading-5">
          <span className="flex items-center gap-1 min-w-0">{name}<BadgeMarks b={p.badges} />{p.demo && <DemoMark />}</span>
          <span className="text-ink-3 truncate">@{p.company_handle}</span>
        </div>
        {menu && <div className="-mr-2 -mt-1 shrink-0">{menu}</div>}
      </div>
      {body}
      {carried}
      <p className="mt-4 flex flex-wrap gap-x-1 text-[15px] leading-5 text-ink-2"><span>{fmtDateTime(p.created_at, tz)}</span><span aria-hidden>·</span><span>{record}</span></p>
      {acts}
      {!p.tombstone && member && (
        <>
          {openJob && (postGate.ok || postGate.why) && <div id="offer" className="grid gap-2 border-t border-line py-3 scroll-mt-[120px]"><b className="text-[15px] font-bold">Offer to fill the job</b><ActForm gate={postGate} action={A.offerAction} submit="Offer to fill it" tone="brand" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Your offer" placeholder="Your offer: what you would do, by when" className="py-2 flex-1 basis-full sm:basis-auto min-w-0 sm:min-w-[180px]" maxLength={1000} required /></ActForm></div>}
          {!gate.ok && gate.why && <div className="border-t border-line py-3"><WhyNot why={gate.why} /></div>}
        </>
      )}
    </article>
  );

  // a post that names a field (and carries no job, whose face already wears its colour) wears that field's rule and a breath of its colour
  const hued = !reply && !p.job_code && !!fieldHue;
  const rowClass = `wire-row grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 px-4 pt-2.5 border-b border-line ${reply ? "" : "is-nav"} ${hued ? "wire-hued" : ""}`;
  const rowStyle = hued ? ({ "--wh-deep": fieldHue!.deep } as React.CSSProperties) : undefined;
  const inner = (
    <>
      {context && <><span aria-hidden className="flex justify-end items-center text-ink-2">{context.icon}</span><p className="pb-1 text-[13px] leading-4 font-semibold text-ink-2">{context.say}</p></>}
      <div className="flex flex-col items-center">
        {avatar}
        {/* the thread's line runs down from the poster to the replies under the post */}
        {peeks && <span aria-hidden className="w-0.5 flex-1 min-h-2 mt-1 rounded-full bg-line" />}
      </div>
      <div className="min-w-0 pb-1">
        <div className="flex items-start gap-2">
          <div className="flex items-center gap-1 min-w-0 flex-1 text-[15px] leading-5 whitespace-nowrap">
            {name}<BadgeMarks b={p.badges} />{p.demo && <DemoMark />}
            <span className="min-w-0 shrink-[3] truncate text-ink-3">@{p.company_handle}</span>
            <span aria-hidden className="text-ink-3">·</span>
            {reply ? <span className="shrink-0 text-ink-3">{time}</span> : <Link href={thread} aria-label={`${fmtDateTime(p.created_at, tz)}, open the post`} className="shrink-0 text-ink-3 hover:underline">{time}</Link>}
          </div>
          {menu && <div className="-mr-2 -my-1.5 shrink-0">{menu}</div>}
        </div>
        <p className="mb-0.5 text-[13px] leading-4 text-ink-2 truncate">{record}</p>
        {body}
        {carried}
        {acts}
      </div>
      {peeks && replies.map((r, i) => (
        <Fragment key={r.id}>
          <div className="flex flex-col items-center">
            <Monogram name={r.company_name} size={32} />
            {(i < replies.length - 1 || more > 0) && <span aria-hidden className="w-0.5 flex-1 min-h-2 mt-1 rounded-full bg-line" />}
          </div>
          <div className="min-w-0 pb-2.5">
            <div className="flex items-center gap-1 min-w-0 text-[15px] leading-5 whitespace-nowrap"><Link href={`/record/${r.company_handle}`} className="font-bold truncate hover:underline"><Faced face={r.company_face}>{r.company_name}</Faced></Link><span className="min-w-0 shrink-[3] truncate text-ink-3">@{r.company_handle}</span><span aria-hidden className="text-ink-3">·</span><span className="shrink-0 text-ink-3">{ago(served, r.created_at, tz)}</span></div>
            <p className={PARA}><Rich text={r.body} /></p>
          </div>
        </Fragment>
      ))}
      {/* two replies at most under a post on the list; the rest are a press away on its thread (user 2026-11-27: "show only 2 comments and if
          more, put see more") */}
      {peeks && more > 0 && <><span aria-hidden className="flex justify-center"><span className="w-0.5 h-3 rounded-full bg-line" /></span><Link href={thread} className="pb-3 inline-flex items-baseline gap-1.5 text-[14px] leading-5 font-semibold text-brand-ink hover:underline justify-self-start">See more<span className="font-normal text-ink-3">· {more} more repl{more === 1 ? "y" : "ies"}</span></Link></>}
    </>
  );
  // on the list the whole row opens its thread, as X's does; a reply under its post is already on its thread's page
  return reply ? <article className={rowClass}>{inner}</article> : <RowNav href={thread} className={rowClass} style={rowStyle}>{inner}</RowNav>;
}

/** The replies under a post on its own page, rows with a hairline between them; how many is said to a screen reader. */
export function Replies({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return <section aria-label={title}><h2 className="sr-only">{count} {count === 1 ? "reply" : "replies"}</h2>{children}</section>;
}
