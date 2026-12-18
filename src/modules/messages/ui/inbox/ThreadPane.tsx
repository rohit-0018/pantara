// The right pane (prototype InboxView + Composer, in the X layout): the head with the face, the name and a quiet line of who it is with,
// its round controls (the call, Cut a job from this, More with mute, archive and report), the panels those open under it, the thread,
// and the one rounded composer at the foot with what the message goes to said over it.
import Link from "next/link";
import "./inbox-depth.css";
import { cx, StateMark } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { fmtDateTime, zoneLabel, type Fmt } from "@/core/when";
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { sendAction, muteAction, archiveAction, toJobAction, reportConversationAction, openAction, bookCallAction } from "@/app/_actions/messages";
import type { thread } from "../../queries";
import type { threadMarks } from "../../inbox-queries";
import type { ThreadKeep } from "../../thread-href";
import { isSystemNote } from "../../schema";
import { CutScope, CutButton, CutPanel, CutClose } from "./CutJob";
import { CURRENCIES } from "@/core/money";
import { fiatWords, cryptoOn } from "@/core/rail-words";
import { PaymentTermsFields } from "@/modules/jobs/ui/PaymentTermsFields";
import { CANNOT_TAKE_WORK } from "@/modules/jobs/schema";
import { WhyNot } from "@/ui/WhyNot";
import { FaceMark, faceInk } from "@/ui/FaceName";
import { IconDialog } from "./IconDialog";
import { BellIcon, ArchiveIcon, FlagIcon, MutedMark, CallIcon, CutIcon, iconBtn } from "./marks";
import { Face } from "./Face";
import { MenuSet } from "./MenuSet";
import { PaneHead } from "./PaneHead";
import { Messages, Opening } from "./Messages";
import { Composer } from "./Composer";
import { titleOf } from "./ConversationList";

type Thread = NonNullable<Awaited<ReturnType<typeof thread>>>;
type Marks = Awaited<ReturnType<typeof threadMarks>>;
type Gate = () => { ok: true } | { ok: false; why: string };

// the More menu's rows: an ActForm whose own submit button is drawn as a full-width menu row (icon, then its name), never lifting
const ROW = "[&>div]:mt-0 [&>div]:w-full [&_button]:w-full! [&_button]:justify-start! [&_button]:gap-3! [&_button]:min-h-10! [&_button]:px-3! [&_button]:py-0! [&_button]:rounded-[14px]! [&_button]:bg-transparent! [&_button]:shadow-none! [&_button]:transform-none! [&_button]:text-[14px]! [&_button]:text-ink! [&_button:hover]:bg-[color:var(--tint-brand)]!";
const DOOR = "flex items-center gap-3 w-full min-h-10 px-3 rounded-[14px] text-[14px] font-semibold text-ink hover:bg-[color:var(--tint-brand)] cursor-pointer";
const linkJoin = (els: React.ReactNode[]) => els.reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, ", ", el] : [el]), []);

export function ThreadPane({ t, me, tz, marks, fields, gate, standings, keep = {}, currency = "GBP", level = 1, back = true }: {
  t: Thread; me: string; tz: Fmt; /** the member's own, the default for a job made from the thread */ currency?: string; marks: Marks; fields: { id: string; name: string; open: boolean }[]; gate: Gate;
  /** each member company's standing as its record shows it to this viewer (null: hidden from them) */ standings: Map<string, number | null>;
  /** the side list's filters, carried through paging */ keep?: ThreadKeep; /** 2 when the page has its own h1 (the Inbox) */ level?: 1 | 2; /** the way back to the list, for a phone that shows the thread alone */ back?: boolean;
}) {
  // the terms to carry into a job cut from this thread: the last thing said in it, which the poster edits before posting
  const terms = [...t.messages].reverse().find((m) => m.state !== "held" && m.body.trim() && !isSystemNote(m.body))?.body ?? ""; // a person's words, never a cut's notice (24 T-8)
  const others = t.members.filter((m) => m.company_id !== me);
  const one = others.length === 1 ? others[0]! : null;
  // a job room is named by its job, never its code (the room's own title was "<code> · <title>" when it opened)
  const title = (t.kind === "job" ? t.job?.title ?? titleOf({ kind: t.kind, title: t.title, job_code: t.job?.code, others }) : t.title ?? others.map((o) => o.name).join(", ")) || "Conversation";
  const faced = !t.title && t.kind === "direct" && one ? one : null; // a company's own name wears its face's ink
  const cuttable = t.kind === "direct" && !!one; // the act cuts only between two companies (gap P3-1)
  const canTake = cuttable && one!.state === "active"; // the company messages.toJob would refuse is told so here, not after the form
  const call = t.call ? `Call · ${fmtDateTime(t.call.starts_at, tz)}${t.call.state === "proposed" ? " · asked" : ""}` : null;
  const people = linkJoin(others.map((o) => <Link key={o.company_id} className="font-semibold text-ink-2 hover:underline" href={`/record/${o.handle}`}>{o.name}</Link>));
  // a viewer's reason is said once on the page (sayOnce): at the composer, where it is read, not inside the closed More menu
  const writeGate = gate();
  const stack = t.members.length > 2 && ( // who is in a room of three or more, as faces (prototype: avatars + "3 companies")
    <span aria-hidden className="flex shrink-0 -space-x-1.5">{t.members.slice(0, 5).map((m) => <span key={m.company_id} className="rounded-[6px] ring-2 ring-[color:var(--color-surface)]"><Face kind="direct" name={m.name} other={m} size={20} /></span>)}</span>
  );
  return (
    <CutScope>
    <section key={t.id} id={`thread-${t.id}`} className="ib-pane flex flex-col h-full min-h-0 min-w-0" aria-label="Conversation">
      <PaneHead level={level} back={back} face={<Face kind={t.kind} name={t.kind === "job" ? one?.name ?? title : title} other={t.kind === "society" ? null : one ?? others[0]} size={40} />}
        title={<><span className="truncate max-sm:whitespace-normal max-sm:line-clamp-2" style={faced ? { color: faceInk(faced.face) } : undefined}>{title}</span>{faced && <FaceMark face={faced.face} />}{t.me.muted && <MutedMark size={15} className="inline-flex shrink-0 text-ink-3" />}</>}
        sub={<>{stack}<span className="truncate max-sm:whitespace-normal max-sm:line-clamp-2">{t.kind === "job" ? <>Job room{others.length > 0 && <> with {people}</>}</>
          : t.kind === "society" ? <>Society room · {t.members.length} companies</>
          : one ? <>@{one.handle} · <Link className="font-semibold text-ink-2 hover:underline" href={`/record/${one.handle}`}>Their record</Link> · <Link className="hover:underline" href={`/with/${one.handle}`}>Your shared page</Link></>
          : <>{t.members.length} companies · with {people}</>}</span></>}>
        <MenuSet className="flex items-center gap-0.5 shrink-0">
          {t.call && call ? <Link href={`/call/${t.call.id}`} aria-label={call} title={call} className={cx(iconBtn, "text-brand-ink")}><CallIcon /></Link>
            : canTake && <CutButton panel="book-call" icon label="Book a call"><CallIcon /></CutButton>}
          {canTake && <CutButton label="Cut a job from this"><CutIcon /><span className="max-sm:sr-only">Cut a job</span></CutButton>}
          <details data-menu className="relative shrink-0 [&>summary::-webkit-details-marker]:hidden">
            <summary title="More" aria-label="More" className={cx(iconBtn, "list-none")}><Icon name="more" size={20} /></summary>
            {/* each row says what it does; the title says what follows from it. Mute and archive toggle in place, Report opens a modal */}
            <div className="ib-menu absolute right-0 z-30 mt-2 w-[236px] rounded-[20px] bg-surface border border-line p-1.5 grid gap-0.5">
              <div title={t.me.muted ? "Muted · notifications off. Press to turn them back on" : "Mute · no notifications from this room"}>
                <ActForm gate={gate()} action={muteAction} submit={t.me.muted ? "Unmute" : "Mute"} label={<><BellIcon muted={!t.me.muted} />{t.me.muted ? "Unmute" : "Mute"}</>} tone="quiet" follow={false} silent className={ROW}><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.muted ? "0" : "1"} /></ActForm>
              </div>
              <div title={t.me.archived ? "Archived · hidden. Press to bring it back" : "Archive · hidden until somebody writes"}>
                <ActForm gate={gate()} action={archiveAction} submit={t.me.archived ? "Unarchive" : "Archive"} label={<><ArchiveIcon />{t.me.archived ? "Unarchive" : "Archive"}</>} tone="quiet" silent className={ROW}><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.archived ? "0" : "1"} /></ActForm>
              </div>
              <IconDialog label="Report this conversation" title="Report this conversation" lead="Say what is wrong; an operator reads it and the room is not told." trigger={<><FlagIcon />Report</>} className={DOOR}>
                <ActForm gate={gate()} action={reportConversationAction} submit="Report" follow={false} className="grid gap-3 pt-1">
                  <input type="hidden" name="conversationId" value={t.id} />
                  <Field label="Why you are reporting it"><Textarea name="reason" rows={3} minLength={3} maxLength={1000} required /></Field>
                </ActForm>
              </IconDialog>
            </div>
          </details>
        </MenuSet>
      </PaneHead>
      {cuttable && !canTake && <WhyNot why={CANNOT_TAKE_WORK} className="shrink-0 px-4 md:px-5 py-2.5 border-b border-line-2" />}

      {canTake && !t.call && (
        <CutPanel panel="book-call">
          <div className="rounded-[20px] bg-sunk p-4 md:p-5 grid gap-3">
            <p className="text-[14px] text-ink leading-[1.5] max-w-[64ch]">When suits you? {one!.name} accepts the time or suggests another; the call has its own page that only the two of you can open.</p>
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
            <p className="text-[14px] text-ink leading-[1.5] max-w-[64ch]">It drafts a job from what was agreed in this thread. Check it here: nothing reaches {one!.name} until you say yes, and it is offered to them directly, never put on the open Market.</p>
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

      <Messages t={t} me={me} tz={tz} marks={marks} standings={standings} keep={keep} title={title} />

      {/* no line over the box: the pane's head already names the room, the company or the job (user 2026-11-27: "remove this text") */}
      <Composer gate={writeGate} action={sendAction} hidden={{ conversationId: t.id }} file />
    </section>
    </CutScope>
  );
}

/** The right pane when a company is being written to for the first time (`/inbox?with=handle`): the new chat's opening, then the composer. */
export function WritePane({ company, gate, back = true }: { company: { id: string; name: string; handle: string; logo?: string | null }; gate: { ok: true } | { ok: false; why: string }; back?: boolean }) {
  return (
    <section className="ib-pane flex flex-col h-full min-h-0 min-w-0" aria-label={`Write to ${company.name}`}>
      <PaneHead back={back} face={<Face kind="direct" name={company.name} other={company} size={40} />}
        title={<Link className="truncate hover:underline" href={`/record/${company.handle}`}>{company.name}</Link>} sub={<span className="truncate">@{company.handle} · a new conversation</span>} />
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid content-center px-4 py-4">
        <Opening face={<Face kind="direct" name={company.name} other={company} size={72} />} name={company.name} door={{ href: `/record/${company.handle}`, label: "Their record" }}
          sub={<>@{company.handle}<br />Their contact rule is applied when you send, not just shown: a message outside it is held, and delivered if they open up.</>} />
      </div>
      <Composer gate={gate} action={openAction} hidden={{ toCompanyId: company.id }} required />
    </section>
  );
}
