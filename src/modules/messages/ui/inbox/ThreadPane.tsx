// The right pane (prototype InboxView + Composer): the open conversation's title and who is in it, its controls, the thread
// with a date rule where the day changes and a time on every line, their bubbles left (name, standing, time) and ours right, a job cut
// from the thread as its own chip, "Book a call" between two companies, and the composer.
import Link from "next/link";
import "./inbox-depth.css";
import "./thread-depth.css";
import { cx, Label, StateMark } from "@/ui/proto";
import { fmtDate, fmtDateTime, zoneLabel, type Fmt } from "@/core/when";
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { FileInput } from "@/ui/FileInput";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { sendAction, muteAction, archiveAction, toJobAction, reportConversationAction, openAction, bookCallAction } from "@/app/_actions/messages";
import type { thread } from "../../queries";
import type { threadMarks } from "../../inbox-queries";
import { clockOf } from "./since";
import { threadHref, type ThreadKeep } from "../../thread-href";
import { isSystemNote, cutCodeOf } from "../../schema";
import { CutScope, CutButton, CutPanel, CutClose } from "./CutJob";
import { CURRENCIES } from "@/core/money";
import { fiatWords, cryptoOn } from "@/core/rail-words";
import { PaymentTermsFields } from "@/modules/jobs/ui/PaymentTermsFields";
import { CANNOT_TAKE_WORK } from "@/modules/jobs/schema";
import { WhyNot } from "@/ui/WhyNot";
import { Faced } from "@/ui/FaceName";
import { CompanyMark } from "@/ui/CompanyMark";
import { IconDialog } from "./IconDialog";
import { BellIcon, ArchiveIcon, FlagIcon, MutedMark } from "./marks";

type Thread = NonNullable<Awaited<ReturnType<typeof thread>>>;
type Marks = Awaited<ReturnType<typeof threadMarks>>;
type Gate = () => { ok: true } | { ok: false; why: string };

const pane = "rounded-[40px] bg-surface min-w-0";
// the header menu's icon buttons: an ActForm whose own submit button is squared to a 40px icon; ACTIVE_BTN tints it when the room
// is in that state (muted, archived)
const ICON_BTN = "[&>div]:mt-0 [&_button]:size-10! [&_button]:min-h-0! [&_button]:px-0! [&_button]:justify-center";
const ACTIVE_BTN = "[&_button]:bg-[color-mix(in_srgb,var(--color-brand)_22%,transparent)]! [&_button]:text-ink!";

/** An attachment said in words: what kind of file, and about how big ("PDF · under 1 KB", "PNG image · 2.4 MB"). */
const KIND_OF: Record<string, string> = { "application/pdf": "PDF", "image/png": "PNG image", "image/jpeg": "JPEG image", "image/webp": "WebP image" };
export function fileWords(mime: string | null, bytes: number | string | bigint | null): string {
  const n = Number(bytes ?? 0);
  const size = n < 1024 ? "under 1 KB" : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(mime && KIND_OF[mime]) ?? "File"} · ${size}`;
}

/** A message body with every job address in it as a link: "Posted as job J-… : /jobs/J-…" opens the job (walkthrough 22 F, S-4). */
function Body({ text }: { text: string }) {
  const parts = text.split(/(\/jobs\/J-[A-Z0-9]+)/g);
  return <>{parts.map((p, i) => (i % 2 ? <Link key={i} className="underline font-semibold" href={p}>{p.slice(6)}</Link> : p))}</>;
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** The day a run of messages fell on, as a quiet centered pill — the chat-app day divider. */
function DayPill({ label }: { label: string }) {
  return <div className="justify-self-center my-2.5 rounded-full bg-sunk px-3 py-1 text-[10.5px] font-bold tracking-[0.1em] uppercase text-ink-3">{label}</div>;
}


export function ThreadPane({ t, me, tz, marks, fields, gate, standings, keep = {}, currency = "GBP", level = 1, back = true }: {
  t: Thread; me: string; tz: Fmt; /** the member's own, the default for a job made from the thread */ currency?: string; marks: Marks; fields: { id: string; name: string; open: boolean }[]; gate: Gate;
  /** each member company's standing as its record shows it to this viewer (null: hidden from them) */ standings: Map<string, number | null>;
  /** the side list's filters, carried through paging */ keep?: ThreadKeep; /** 2 when the page has its own h1 (the Inbox) */ level?: 1 | 2; /** the way back to the list, for a phone that shows the thread alone */ back?: boolean;
}) {
  // the terms to carry into a job cut from this thread: the last thing said in it, which the poster edits before posting
  const terms = [...t.messages].reverse().find((m) => m.state !== "held" && m.body.trim() && !isSystemNote(m.body))?.body ?? ""; // a person's words, never a cut's notice (24 T-8)
  const others = t.members.filter((m) => m.company_id !== me);
  const faceOf = new Map(t.members.map((m) => [m.company_id, m.face]));
  const markOf = new Map(t.members.map((m) => [m.company_id, { handle: m.handle, logo: m.logo }])); // the company's mark for its message avatar
  const title = t.title ?? others.map((o) => o.name).join(", ");
  const lastMine = [...t.messages].reverse().find((m) => m.company_id === me && m.state !== "held");
  const delivered = lastMine ? marks.deliveredAt.get(lastMine.id) ?? null : null;
  const seen = !!(delivered && marks.othersReadTo && marks.othersReadTo >= delivered);
  const days = t.messages.map((m) => fmtDate(m.created_at, tz));
  const Title = level === 1 ? "h1" : "h2";
  const cuttable = t.kind === "direct" && others.length === 1; // the act cuts only between two companies (gap P3-1)
  const canTake = cuttable && others[0]!.state === "active"; // the company messages.toJob would refuse is told so here, not after the form
  const hue = t.kind === "direct" ? { bg: "var(--color-d-fe-room)", fg: "var(--color-d-fe-deep)" } : t.kind === "job" ? { bg: "var(--color-held-room)", fg: "var(--color-held-deep)" } : { bg: "var(--color-d-gr-room)", fg: "var(--color-d-gr-deep)" };
  const n = t.members.length;
  return (
    <CutScope>
    <section id={`thread-${t.id}`} className={cx(pane, "inbox-open")} aria-label="Conversation">
      <div className="px-5 md:px-7 pt-5 pb-4 grid gap-2">
        {(back || t.kind !== "direct") && <div className="text-[11.5px] text-ink-3 flex items-center gap-1.5 flex-wrap">
          {back && <Link className="inline-flex items-center min-h-6 hover:underline font-semibold lg:hidden" href="/inbox">← Inbox</Link>}{/* 24px at least to tap (25 X-14); beside the list a wide screen needs no way back */}
          {t.kind === "job" && <><span className={back ? "lg:hidden" : "hidden"}>·</span> job room · <Link className="font-mono hover:underline" href={`/jobs/${t.job?.code}`}>{t.job?.code}</Link>{t.job?.state && <StateMark state={t.job.state} size="sm" />}</>}
          {t.kind === "society" && <><span className={back ? "lg:hidden" : "hidden"}>·</span> society room</>}
        </div>}
        <div className="relative flex items-start justify-between gap-3 flex-wrap">
          <div className="grid gap-1.5 min-w-0 flex-1 basis-[220px]">
            {/* muted is the slashed bell beside the name, not a word (its meaning rides the tooltip and the screen reader) */}
            <Title className="font-display font-[800] text-[20px] md:text-[24px] tracking-[-0.03em] leading-[1.05] [overflow-wrap:anywhere] flex items-center gap-2 min-w-0">{!t.title && others.length === 1 ? <Faced face={others[0]!.face} size={12}>{title}</Faced> : title || "Conversation"}{t.me.muted && <MutedMark size={17} className="inline-flex text-ink-3 shrink-0" />}</Title>
            {/* who is in it, as faces and a count (prototype: avatars + "2 people"); the members of a room here are companies */}
            <div className="flex items-center gap-2 min-w-0">
              <span aria-hidden className="flex shrink-0">{t.members.slice(0, 6).map((m, i) => <span key={m.company_id} className={cx("w-[22px] h-[22px] grid place-items-center rounded-full text-[9.5px] font-bold font-display ring-2 ring-surface", i > 0 && "-ml-1.5")} style={m.company_id === me ? { background: "var(--color-ink)", color: "var(--color-paper)" } : { background: hue.bg, color: hue.fg }}>{initials(m.name)}</span>)}</span>
              <p className="text-[12.5px] text-ink-2 truncate">
                {n} {n === 1 ? "company" : "companies"} ·{" "}
                {cuttable
                  ? <><Link className="font-semibold hover:underline" href={`/record/${others[0]!.handle}`}>Their record</Link> · <Link className="hover:underline" href={`/with/${others[0]!.handle}`}>your shared page</Link></>
                  : <>with {others.map((o) => <Link key={o.company_id} className="font-semibold hover:underline" href={`/record/${o.handle}`}><Faced face={o.face}>{o.name}</Faced></Link>).reduce<React.ReactNode[]>((acc, el, i) => i ? [...acc, ", ", el] : [el], [])}</>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 max-w-full">
          {t.call ? <Link href={`/call/${t.call.id}`} className="inline-flex items-center min-h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold whitespace-nowrap hover:bg-line">Call · {fmtDateTime(t.call.starts_at, tz)}{t.call.state === "proposed" ? " · asked" : ""}</Link>
            : canTake && <CutButton panel="book-call" dark={false}>Book a call</CutButton>}
          {canTake && <CutButton />}
          <details data-menu className="max-sm:static relative shrink-0 [&>summary::-webkit-details-marker]:hidden">{/* on a phone the menu hangs from the header's right edge, wherever it wrapped to (W3 QA2) */}
            {/* just the dots; "More" in the tooltip */}
            <summary title="More" aria-label="More" className="cursor-pointer list-none grid place-items-center size-10 rounded-full bg-sunk text-ink-2 hover:bg-line hover:text-ink"><span aria-hidden className="text-[17px] leading-none">⋯</span></summary>
            {/* three icon buttons, no text: mute, archive, report; each says what it does in its tooltip, and an active one (muted,
                archived) wears the brand tint. The icon-sized button comes from the overrides on the ActForm's own button. */}
            {/* three icons in a column, nothing else: mute and archive toggle in place (the icon is the state), Report opens a modal.
                The pill is lifted off the same-coloured pane and sized to its icons, so nothing inside can stretch it. */}
            <div className="absolute right-0 z-20 mt-2 w-[54px] rounded-full p-[7px] flex flex-col items-center gap-1.5" style={{ background: "color-mix(in srgb, var(--color-ink) 9%, var(--color-surface))", boxShadow: "0 0 0 1px var(--color-line)" }}>
              <span title={t.me.muted ? "Muted · notifications off. Press to turn them back on" : "Mute · no notifications from this room"} className="inline-flex">
                <ActForm gate={gate()} action={muteAction} submit={t.me.muted ? "Unmute" : "Mute"} label={<BellIcon muted={t.me.muted} />} tone="quiet" follow={false} silent className={cx(ICON_BTN, t.me.muted && ACTIVE_BTN)}><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.muted ? "0" : "1"} /></ActForm>
              </span>
              <span title={t.me.archived ? "Archived · hidden. Press to bring it back" : "Archive · hidden until somebody writes"} className="inline-flex">
                <ActForm gate={gate()} action={archiveAction} submit={t.me.archived ? "Unarchive" : "Archive"} label={<ArchiveIcon />} tone="quiet" silent className={cx(ICON_BTN, t.me.archived && ACTIVE_BTN)}><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.archived ? "0" : "1"} /></ActForm>
              </span>
              <IconDialog label="Report this conversation" title="Report this conversation" lead="Say what is wrong; an operator reads it and the room is not told." trigger={<FlagIcon />}>
                <ActForm gate={gate()} action={reportConversationAction} submit="Report" follow={false} className="grid gap-3 pt-1">
                  <input type="hidden" name="conversationId" value={t.id} />
                  <Field label="Why you are reporting it"><Textarea name="reason" rows={3} minLength={3} maxLength={1000} required /></Field>
                </ActForm>
              </IconDialog>
            </div>
          </details>
          </div>
        </div>
        {cuttable && !canTake && <WhyNot why={CANNOT_TAKE_WORK} />}
      </div>

      {canTake && !t.call && (
        <CutPanel panel="book-call">
          <div className="rounded-[20px] bg-sunk p-4 md:p-5 grid gap-3">
            <p className="text-[14px] text-ink leading-[1.5] max-w-[64ch]">When suits you? {others[0]!.name} accepts the time or suggests another; the call has its own page that only the two of you can open.</p>
            <ActForm gate={gate()} action={bookCallAction} submit="Ask for the call" tone="dark" after={<CutClose />} className="grid md:grid-cols-2 gap-3">
              <input type="hidden" name="conversationId" value={t.id} />
              <Field label="When" hint={`In your zone, ${zoneLabel(tz.timezone)}.`}><Input name="startsAt" type="datetime-local" required /></Field>
              <Field label="Where you meet (optional)" hint="A meeting link, starting https://"><Input name="link" type="url" maxLength={500} placeholder="https://" /></Field>
              <div className="md:col-span-2"><Field label="A note (optional)"><Textarea name="note" rows={2} maxLength={1000} /></Field></div>
            </ActForm>
          </div>
        </CutPanel>
      )}

      {canTake && (
        <CutPanel>
          <div className="rounded-[20px] bg-brand-soft p-4 md:p-5 grid gap-3">
            <p className="text-[14px] text-ink leading-[1.5] max-w-[64ch]">It drafts a job from what was agreed in this thread. Check it here: nothing reaches {others[0]!.name} until you say yes, and it is offered to them directly, never put on the open Market.</p>
            <ActForm gate={gate()} action={toJobAction} submit="Yes, do it" tone="dark" after={<CutClose />} className="grid md:grid-cols-2 gap-3">
              <input type="hidden" name="conversationId" value={t.id} />
              <Field label="Title"><Input name="title" required maxLength={160} /></Field>
              <Field label="Field" hint={fields.some((f) => !f.open) ? "A field marked not open yet cannot be posted in until an operator opens it." : undefined}><Select name="fieldId" defaultValue={fields.find((f) => f.open)?.id}>{fields.map((f) => <option key={f.id} value={f.id} disabled={!f.open}>{f.name}{f.open ? "" : " (not open yet)"}</option>)}</Select></Field>{/* as on Post work: a closed field is refused only after submit otherwise (24 T-6) */}
              <Field label="Price"><Input name="price" inputMode="decimal" required /></Field>
              <Field label="Currency"><Select name="currency" defaultValue={currency}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>
              <Field label="What done means"><Input name="criteria" placeholder="One criterion" required /></Field>
              <PaymentTermsFields fiatLabel={fiatWords()} crypto={cryptoOn()} />
              <div className="md:col-span-2"><Field label="The terms agreed" hint="Carried from the last message here; edit it to what you both agreed. It becomes the job's description."><Textarea name="description" rows={3} maxLength={6000} defaultValue={terms} /></Field></div>
            </ActForm>
          </div>
        </CutPanel>
      )}

      <div role="region" aria-label="Message history" tabIndex={0} className="border-t border-line-2 flex flex-col-reverse min-h-[min(44dvh,420px)] max-h-[62dvh] overflow-y-auto overscroll-contain">{/* a scroll box is reached by keyboard (axe scrollable-region-focusable, W3 QA2) */}
        {/* a log: a message that arrives on refresh is read out, and only that one; what was already there is not (25 X-9) */}
        <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Messages" className="px-3 md:px-6 py-5 grid gap-1">
          {/* the newest page shows first; older messages are a page away, never cut off (gap P3-5) */}
          {(t.older || t.paged) && <p className="text-[12.5px] text-ink-2 flex gap-3 justify-center pb-2">{t.older && <Link className="underline font-semibold" href={threadHref(t.id, keep, t.older)} scroll={false}>Older messages</Link>}{t.paged && <Link className="underline font-semibold" href={threadHref(t.id, keep)}>Back to the newest</Link>}</p>}
          {t.messages.length === 0 ? <p className="text-[13px] text-ink-3 px-1">Nothing said yet.</p> : t.messages.map((m, i) => {
            const mine = m.company_id === me;
            const prev = t.messages[i - 1]; const next = t.messages[i + 1];
            const rule = i === 0 || days[i] !== days[i - 1] ? days[i] : null;
            const cut = cutCodeOf(m.body);
            const standing = mine ? null : standings.get(m.company_id) ?? null;
            const mark = markOf.get(m.company_id);
            // consecutive messages from one sender, same day, both plain, are one group: the name and avatar show once, the time once at its foot
            const startsGroup = !!rule || !!cut || !prev || prev.company_id !== m.company_id || (mine && prev.person_name !== m.person_name) || !!cutCodeOf(prev.body) || prev.state === "held" || m.state === "held";
            const endsGroup = !!cut || !next || next.company_id !== m.company_id || (mine && next.person_name !== m.person_name) || days[i + 1] !== days[i] || !!cutCodeOf(next.body) || next.state === "held" || m.state === "held";
            if (cut) return ( // the line the cut act writes, shown as the job it made (prototype: "Job cut from this message · TK-0948")
              <div key={m.id} className="grid gap-1.5 py-2">
                {rule && <DayPill label={rule} />}
                <div className={cx("flex", mine ? "justify-end" : "justify-start")}>
                  <Link href={`/jobs/${cut}`} className="inline-flex items-center gap-2 min-h-9 px-3.5 rounded-full text-[13px] font-semibold hover:underline max-w-full" style={{ background: "var(--color-d-le-room)", color: "var(--color-d-le-deep)" }}>
                    <span className="truncate">Job cut from this conversation · <span className="font-mono">{cut}</span></span>
                    <span className="font-mono text-[10.5px] font-normal shrink-0">{clockOf(m.created_at, tz)}</span>
                  </Link>
                </div>
              </div>
            );
            return (
              <div key={m.id} className="grid gap-1">
                {rule && <DayPill label={rule} />}
                {/* the sender's name and standing, once above the group (theirs); indented past the avatar column */}
                {!mine && startsGroup && (
                  <span className="inline-flex items-baseline gap-2 flex-wrap text-[12px] pl-10 mt-2.5">
                    <span className="font-semibold text-ink"><Faced face={faceOf.get(m.company_id)}>{m.company_name}</Faced>{m.person_name && <span className="font-normal text-ink-2"> · {m.person_name}</span>}</span>
                    {standing !== null && <span className="rounded-[6px] px-1.5 py-px text-[10.5px] font-bold bg-brand-soft text-ink-2" title="Their standing, 0 to 100, as their record shows it to you">standing <span className="font-mono">{standing}</span></span>}
                  </span>
                )}
                {/* which colleague sent your own company's message, once above their group (review of #36) */}
                {mine && startsGroup && m.person_name && <span className="justify-self-end text-[12px] text-ink-3 mt-2.5">{m.person_name}</span>}
                <div className={cx("flex items-end gap-2", mine ? "justify-end" : "justify-start", mine && startsGroup && !rule && !m.person_name && "mt-2.5")}>
                  {/* their mark beside the last bubble of a group; a spacer keeps the rest of the group aligned under it */}
                  {!mine && (endsGroup && mark ? <CompanyMark handle={mark.handle} logo={mark.logo} size={30} /> : <span aria-hidden className="w-[30px] shrink-0" />)}
                  <div className={cx("max-w-[82%] md:max-w-[74%] grid gap-1 min-w-0", mine ? "justify-items-end" : "justify-items-start")}>
                    {m.body && (
                      <div className={cx("px-3.5 py-2.5 text-[14.5px] leading-[1.45] whitespace-pre-wrap [overflow-wrap:anywhere]",
                        mine ? "bg-ink text-paper" : "text-ink",
                        // round corners, with the near corner on the sender's edge cut in; grouped bubbles keep both near corners cut
                        mine ? (startsGroup ? "rounded-[18px_18px_6px_18px]" : "rounded-[18px_6px_6px_18px]") : (startsGroup ? "rounded-[18px_18px_18px_6px]" : "rounded-[6px_18px_18px_6px]"),
                        m.state === "held" && "outline-dashed outline-2 outline-ink-3")}
                        style={mine ? undefined : { background: "color-mix(in srgb, var(--color-ink) 7%, var(--color-surface))" }}><Body text={m.body} /></div>
                    )}
                    {m.file_id && <a className="inline-flex items-center min-h-8 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold hover:bg-line" href={`/f/${m.file_id}`}>Attachment · {fileWords(m.mime, m.bytes)}</a>}
                    {m.state === "held" && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>held · {m.held_reason}</span>}
                    {m.state === "released" && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-sunk text-ink-2">released</span>}
                  </div>
                </div>
                {/* the time at the foot of a group, outside the bubble row so the avatar stays level with the bubble; indented past the avatar for theirs */}
                {endsGroup && <span className={cx("font-mono text-[10.5px] text-ink-3", mine ? "justify-self-end pr-1" : "pl-11")}>{lastMine?.id === m.id && delivered ? `${seen ? "Read" : "Delivered"} · ${clockOf(seen ? marks.othersReadTo! : delivered, tz)}` : clockOf(m.created_at, tz)}</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="thread-dock sticky bottom-0 z-10 border-t border-line-2 bg-surface rounded-b-[40px] px-4 md:px-7 py-4">
        <Composer gate={gate()} action={sendAction} hidden={{ conversationId: t.id }} file />
      </div>
    </section>
    </CutScope>
  );
}

/** The right pane when a company is being written to for the first time (`/inbox?with=handle`). */
export function WritePane({ company, gate }: { company: { id: string; name: string; handle: string }; gate: { ok: true } | { ok: false; why: string } }) {
  return (
    <section className={cx(pane, "px-5 md:px-7 py-6 grid gap-4")} aria-label={`Write to ${company.name}`}>
      <div className="grid gap-1">
        <Label>Write to {company.name}</Label>
        <h1 className="font-display font-[800] text-[22px] tracking-[-0.03em]"><Link className="hover:underline" href={`/record/${company.handle}`}>{company.name}</Link></h1>
        <p className="text-[12.5px] text-ink-3 max-w-[60ch]">Their contact rule is applied when you send, not just shown: a message outside it is held, and delivered if they open up.</p>
      </div>
      <Composer gate={gate} action={openAction} hidden={{ toCompanyId: company.id }} required />
    </section>
  );
}

function Composer({ gate, action, hidden, file, required }: { gate: { ok: true } | { ok: false; why: string }; action: FormAction; hidden: Record<string, string>; file?: boolean; required?: boolean }) {
  // input on the left; the attachment picker and Send on the right, in one row
  return (
    <ActForm gate={gate} action={action} submit="Send" tone="brand" className="flex flex-wrap items-end gap-2 [&>div]:mt-0 [&>div]:flex-nowrap [&_button[type=submit]]:min-h-12 [&_button[type=submit]]:px-6">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {/* mk-composer kills the global persimmon :focus-visible outline (globals.css); a faint neutral ring keeps it keyboard-reachable */}
      <textarea name="body" rows={1} maxLength={4000} required={required} aria-label="Message" placeholder="Write a message"
        className="mk-composer flex-1 min-w-0 basis-[200px] min-h-12 max-h-40 rounded-[22px] bg-sunk px-4 py-3.5 text-[14.5px] leading-[1.4] text-ink placeholder:text-ink-3 outline-none focus:ring-1 focus:ring-[color-mix(in_srgb,var(--color-ink)_16%,transparent)] resize-none" />
      {file && <FileInput compact name="file" accept="application/pdf,image/png,image/jpeg,image/webp" aria-label="Attach a PDF or image, up to 10 MB" title="Attach a PDF or image, up to 10 MB" className="shrink-0" />}
    </ActForm>
  );
}
