// The thread, in the messenger's shape (prototype InboxView, the X layout in the house's colours): the day said once where it changes,
// small and centred; their bubbles on the left in a soft neutral, ours on the right in persimmon; a run from one sender drawn as one,
// every bubble round but the run's last, whose corner by its sender is pinched, with the time (and on ours the receipt) under it. A job
// cut from the thread is a card, and a thread with nothing said yet opens on who it is with.
import Link from "next/link";
import { cx, StateMark } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { fmtDate, type Fmt } from "@/core/when";
import { Faced, FaceMark, faceInk } from "@/ui/FaceName";
import type { thread } from "../../queries";
import type { threadMarks } from "../../inbox-queries";
import { cutCodeOf } from "../../schema";
import { threadHref, type ThreadKeep } from "../../thread-href";
import { clockOf } from "./since";
import { Face } from "./Face";
import { PictureView } from "./PictureView";
import { CutIcon } from "./marks";

type Thread = NonNullable<Awaited<ReturnType<typeof thread>>>;
type Marks = Awaited<ReturnType<typeof threadMarks>>;

/** An attachment said in words: what kind of file, and about how big ("PDF · under 1 KB", "PNG image · 2.4 MB"). */
const KIND_OF: Record<string, string> = { "application/pdf": "PDF", "image/png": "PNG image", "image/jpeg": "JPEG image", "image/webp": "WebP image" };
export function fileWords(mime: string | null, bytes: number | string | bigint | null): string {
  const n = Number(bytes ?? 0);
  const size = n < 1024 ? "under 1 KB" : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(mime && KIND_OF[mime]) ?? "File"} · ${size}`;
}

/** A message body with every job address in it as a link: "/jobs/J-…" opens the job (walkthrough 22 F, S-4), said as "the job", not its code. */
function Body({ text }: { text: string }) {
  const parts = text.split(/(\/jobs\/J-[A-Z0-9]+)/g);
  return <>{parts.map((p, i) => (i % 2 ? <Link key={i} className="underline font-semibold" href={p}>the job</Link> : p))}</>;
}

export function Messages({ t, me, tz, marks, standings, keep, title }: {
  t: Thread; me: string; tz: Fmt; marks: Marks; standings: Map<string, number | null>; keep: ThreadKeep; /** the conversation's name, for its opening */ title: string;
}) {
  const others = t.members.filter((m) => m.company_id !== me);
  const faceOf = new Map(t.members.map((m) => [m.company_id, m.face]));
  const markOf = new Map(t.members.map((m) => [m.company_id, { handle: m.handle, logo: m.logo }]));
  const room = t.members.length > 2; // a room of three or more names its speakers and shows their faces; two companies need neither
  const lastMine = [...t.messages].reverse().find((m) => m.company_id === me && m.state !== "held");
  const delivered = lastMine ? marks.deliveredAt.get(lastMine.id) ?? null : null;
  const seen = !!(delivered && marks.othersReadTo && marks.othersReadTo >= delivered);
  const days = t.messages.map((m) => fmtDate(m.created_at, tz));
  const empty = t.messages.length === 0 && !t.older && !t.paged;
  return (
    // a scroll box is reached by keyboard (axe scrollable-region-focusable, W3 QA2); reversed, so it opens on the newest
    <div role="region" aria-label="Message history" tabIndex={0} className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col-reverse">
      {/* a log: a message that arrives on refresh is read out, and only that one; what was already there is not (25 X-9) */}
      <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Messages" className={cx("flex-1 grid gap-0.5 px-3 md:px-5 py-4", empty ? "content-center" : "content-end")}>
        {/* the newest page shows first; older messages are a page away, never cut off (gap P3-5) */}
        {(t.older || t.paged) && <p className="text-[13px] text-ink-2 flex gap-3 justify-center pb-2">{t.older && <Link className="underline font-semibold" href={threadHref(t.id, keep, t.older)} scroll={false}>Older messages</Link>}{t.paged && <Link className="underline font-semibold" href={threadHref(t.id, keep)}>Back to the newest</Link>}</p>}
        {empty && <Start t={t} others={others} title={title} />}
        {t.messages.map((m, i) => {
          const mine = m.company_id === me;
          const prev = t.messages[i - 1]; const next = t.messages[i + 1];
          const rule = i === 0 || days[i] !== days[i - 1] ? days[i] : null;
          const cut = cutCodeOf(m.body);
          const last = i === t.messages.length - 1 ? "ib-last" : undefined;
          const day = rule && <div className="justify-self-center mt-4 mb-2 text-[12.5px] font-semibold text-ink-3">{rule}</div>;
          if (cut) return ( // the line the cut act writes, shown as the job it made: a card, as a messenger draws a shared post
            <div key={m.id} className={cx("grid gap-1 py-1.5", last)}>
              {day}
              <Link href={`/jobs/${cut}`} className={cx("ib-row grid gap-1.5 w-[min(100%,360px)] rounded-[20px] border border-line px-4 py-3.5 min-w-0", mine ? "justify-self-end" : "justify-self-start")}>
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-3"><CutIcon size={15} />Job cut from this conversation<span className="ml-auto font-normal tabular-nums">{clockOf(m.created_at, tz)}</span></span>
                <span className="text-[14.5px] leading-[1.4] text-ink">{mine ? "You offered it to them directly, not on the open Market." : "Offered to you directly, not on the open Market."}</span>
                <span className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-brand-ink">Open the job <Icon name="arrow" size={15} /></span>
              </Link>
            </div>
          );
          const standing = mine ? null : standings.get(m.company_id) ?? null;
          const mark = markOf.get(m.company_id);
          // consecutive messages from one sender, same day, both plain, are one run: the name shows once over it, the face and the time once at its foot
          const plain = (x?: typeof m) => !!x && !cutCodeOf(x.body) && x.state !== "held";
          const startsGroup = !!rule || !plain(prev) || prev!.company_id !== m.company_id || (mine && prev!.person_name !== m.person_name) || m.state === "held";
          const endsGroup = !plain(next) || next!.company_id !== m.company_id || (mine && next!.person_name !== m.person_name) || days[i + 1] !== days[i] || m.state === "held";
          const who = !mine && startsGroup && (room || m.person_name || standing !== null);
          return (
            <div key={m.id} className={cx("grid gap-1", last, startsGroup && !rule && "mt-2.5")}>
              {day}
              {/* who said it, once over their run, past the face column: the company in a room, the colleague, their standing */}
              {who && (
                <span className={cx("inline-flex items-baseline gap-2 flex-wrap text-[12.5px] text-ink-3", room && "pl-10")}>
                  {room && <span className="font-semibold text-ink-2"><Faced face={faceOf.get(m.company_id)}>{m.company_name}</Faced></span>}
                  {m.person_name && <span>{m.person_name}</span>}
                  {standing !== null && <span className="rounded-full px-2 py-px text-[11.5px] font-semibold bg-sunk text-ink-2" title="Their standing, 0 to 100, as their record shows it to you">Standing {standing}</span>}
                </span>
              )}
              {/* which colleague sent your own company's message, once over their run (review of #36) */}
              {mine && startsGroup && m.person_name && <span className="justify-self-end text-[12.5px] text-ink-3 pr-1">{m.person_name}</span>}
              <div className={cx("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                {!mine && room && (endsGroup && mark ? <Face kind="direct" name={m.company_name} other={mark} size={32} /> : <span aria-hidden className="w-8 shrink-0" />)}
                <div className={cx("max-w-[85%] md:max-w-[72%] grid gap-1 min-w-0", mine ? "justify-items-end" : "justify-items-start")}>
                  {m.body && (
                    <div className={cx("px-4 py-2.5 text-[15px] leading-[1.45] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-[24px]",
                      mine ? (m.state === "held" ? "bg-brand-soft text-ink outline-dashed outline-2 -outline-offset-2 outline-[color:var(--color-brand)]" : "bg-brand text-[#1b1420]") : "ib-them text-ink",
                      endsGroup && (mine ? "rounded-br-[6px]" : "rounded-bl-[6px]"))}><Body text={m.body} /></div>
                  )}
                  {/* a picture is shown as itself, as X shows it (user 2026-11-27: "why is the attachment not displayed as the pic thumbnail"),
                      and opens over the conversation with zoom, never leaving it (PictureView); any other file is a card with its kind and size */}
                  {m.file_id && (m.mime?.startsWith("image/")
                    ? <PictureView src={`/f/${m.file_id}`} alt={`Picture sent: ${fileWords(m.mime, m.bytes)}`}
                        className={cx("block w-fit max-w-full overflow-hidden rounded-[20px] border border-line bg-sunk cursor-zoom-in transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink", endsGroup && !m.body && (mine ? "rounded-br-[6px]" : "rounded-bl-[6px]"))} />
                    : <a className="ib-row inline-flex items-center gap-3 min-h-14 pl-2 pr-4 py-2 rounded-[18px] border border-line text-ink" href={`/f/${m.file_id}`}>
                        <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="doc" size={18} /></span>
                        <span className="grid leading-tight"><span className="text-[13.5px] font-semibold">Attachment</span><span className="text-[12px] text-ink-3">{fileWords(m.mime, m.bytes)}</span></span>
                      </a>)}
                  {m.state === "held" && <span className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold" style={{ background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>held · {m.held_reason}</span>}
                  {m.state === "released" && <span className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold bg-sunk text-ink-2">released</span>}
                </div>
              </div>
              {/* the time at the foot of a run, outside the bubble row so the face stays level with the bubble; on ours the receipt */}
              {endsGroup && <span className={cx("text-[12px] text-ink-3 tabular-nums", mine ? "justify-self-end pr-1" : room ? "pl-10" : "pl-1")}>{lastMine?.id === m.id && delivered ? `${seen ? "Read" : "Delivered"} · ${clockOf(seen ? marks.othersReadTo! : delivered, tz)}` : clockOf(m.created_at, tz)}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** A conversation with nothing said yet opens on who it is with, as a messenger's new chat does: the face, the name, a line, one door. */
export function Opening({ face, name, sub, door }: { face: React.ReactNode; name?: React.ReactNode; sub?: React.ReactNode; door?: { href: string; label: string } }) {
  return (
    <div className="justify-self-center grid justify-items-center gap-1.5 text-center max-w-[46ch] py-6">
      {face}
      {name && <p className="mt-2 flex items-center gap-1 text-[18px] font-[750] text-ink">{name}</p>}
      {sub && <div className="text-[14px] leading-[1.5] text-ink-2">{sub}</div>}
      {door && <Link href={door.href} className="mt-2 inline-flex items-center min-h-10 px-4 rounded-full text-[13.5px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-[color:var(--tint-brand)]">{door.label}</Link>}
    </div>
  );
}

/** The opening of a thread: a job room opens on its job's face and the door to it alone (user 2026-11-27: "only avatar and open the job is
 *  enough"; the head already names it), a two-company thread on the other company, a society's room on its size. */
function Start({ t, others, title }: { t: Thread; others: Thread["members"]; title: string }) {
  const one = others.length === 1 ? others[0]! : null;
  const face = <Face kind={t.kind} name={title} other={one} size={72} />;
  if (t.kind === "job" && t.job) return <Opening face={face} door={{ href: `/jobs/${t.job.code}`, label: "Open the job" }} />;
  if (one && t.kind === "direct") return <Opening face={face} name={<><span style={{ color: faceInk(one.face) }}>{title}</span><FaceMark face={one.face} /></>} sub={`@${one.handle}`} door={{ href: `/record/${one.handle}`, label: "Their record" }} />;
  return <Opening face={face} name={title} sub={`${t.members.length} companies in this room`} />;
}
