// The right pane (prototype InboxView + Composer): the open conversation's title and who is in it, its controls, the thread
// with a date rule where the day changes and a time on every line, their bubbles left and ours right, and the composer.
import Link from "next/link";
import { cx, Label, StateMark } from "@/ui/proto";
import { fmtDate, type Fmt } from "@/core/when";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { sendAction, muteAction, archiveAction, toJobAction, reportConversationAction, openAction } from "@/app/_actions/messages";
import type { thread } from "../../queries";
import type { threadMarks } from "../../inbox-queries";
import { clockOf } from "./since";

type Thread = NonNullable<Awaited<ReturnType<typeof thread>>>;
type Marks = Awaited<ReturnType<typeof threadMarks>>;
type Gate = () => { ok: true } | { ok: false; why: string };

const pane = "rounded-[40px] bg-surface min-w-0 overflow-hidden";

export function ThreadPane({ t, me, tz, marks, fields, gate }: { t: Thread; me: string; tz: Fmt; marks: Marks; fields: { id: string; name: string }[]; gate: Gate }) {
  const others = t.members.filter((m) => m.company_id !== me);
  const title = t.title ?? others.map((o) => o.name).join(", ");
  const lastMine = [...t.messages].reverse().find((m) => m.company_id === me && m.state !== "held");
  const delivered = lastMine ? marks.deliveredAt.get(lastMine.id) ?? null : null;
  const seen = !!(delivered && marks.othersReadTo && marks.othersReadTo >= delivered);
  const days = t.messages.map((m) => fmtDate(m.created_at, tz));
  return (
    <section className={pane} aria-label="Conversation">
      <div className="px-5 md:px-7 pt-6 pb-4 grid gap-3">
        <div className="text-[11.5px] text-ink-3 flex items-center gap-1.5 flex-wrap">
          <Link className="hover:underline" href="/inbox">Inbox</Link> ·
          {t.kind === "job" ? <>job room · <Link className="font-mono hover:underline" href={`/jobs/${t.job?.code}`}>{t.job?.code}</Link>{t.job?.state && <StateMark state={t.job.state} size="sm" />}</> : t.kind === "society" ? "society conversation" : "conversation"}
        </div>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="grid gap-1 min-w-0">
            <h1 className="font-display font-[800] text-[20px] md:text-[24px] tracking-[-0.03em] leading-[1.05] break-words">{title}</h1>
            <p className="text-[12.5px] text-ink-2">
              With {others.map((o) => <Link key={o.company_id} className="font-semibold hover:underline" href={`/record/${o.handle}`}>{o.name}</Link>).reduce<React.ReactNode[]>((acc, el, i) => i ? [...acc, ", ", el] : [el], [])}
              {others.length === 1 && <> · <Link className="underline" href={`/with/${others[0]!.handle}`}>your shared page</Link></>}
              {others.length > 1 && <> · {others.length + 1} companies</>}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap items-start min-w-0 [&_form>div]:mt-0 [&_button]:whitespace-normal [&_button]:text-left">
            <ActForm gate={gate()} action={muteAction} submit={t.me.muted ? "Unmute" : "Mute · no notifications from this room"} tone="quiet" follow={false}><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.muted ? "0" : "1"} /></ActForm>
            <ActForm gate={gate()} action={archiveAction} submit={t.me.archived ? "Unarchive" : "Archive · hidden until somebody writes"} tone="quiet"><input type="hidden" name="conversationId" value={t.id} /><input type="hidden" name="on" value={t.me.archived ? "0" : "1"} /></ActForm>
          </div>
        </div>
      </div>

      <div className="border-t border-line-2 flex flex-col-reverse max-h-[62dvh] overflow-y-auto overscroll-contain">
        <div className="px-4 md:px-7 py-5 grid gap-3.5">
          {t.messages.length === 0 ? <p className="text-[13px] text-ink-3">Nothing said yet.</p> : t.messages.map((m, i) => {
            const mine = m.company_id === me;
            const rule = i === 0 || days[i] !== days[i - 1] ? days[i] : null;
            return (
              <div key={m.id} className="grid gap-1.5">
                {rule && <div className="justify-self-center pt-2 pb-1 text-[10px] font-bold tracking-[0.16em] uppercase text-ink-3">{rule}</div>}
                <div className={cx("flex", mine ? "justify-end" : "justify-start")}>
                  <div className={cx("max-w-[86%] md:max-w-[78%] grid gap-1.5 min-w-0", mine ? "justify-items-end" : "justify-items-start")}>
                    <span className={cx("inline-flex items-baseline gap-2 flex-wrap text-[12px]", mine && "flex-row-reverse")}>
                      {!mine && <span className="font-semibold text-ink">{m.company_name}{m.person_name && <span className="font-normal text-ink-2"> · {m.person_name}</span>}</span>}
                      {mine && m.person_name && <span className="text-ink-3">{m.person_name}</span>}
                      <span className="font-mono text-[10.5px] text-ink-3">{clockOf(m.created_at, tz)}</span>
                      {m.state === "held" && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>held · {m.held_reason}</span>}
                      {m.state === "released" && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-sunk text-ink-2">released</span>}
                    </span>
                    {m.body && <div className={cx("px-4 py-3 text-[14.5px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]", mine ? "bg-ink text-paper rounded-[20px_20px_6px_20px]" : "bg-sunk text-ink rounded-[20px_20px_20px_6px]", m.state === "held" && "outline-dashed outline-2 outline-ink-3")}>{m.body}</div>}
                    {m.file_id && <a className="inline-flex items-center min-h-8 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold hover:bg-line" href={`/f/${m.file_id}`}>Attachment · {m.mime} · {(Number(m.bytes ?? 0) / 1024).toFixed(0)} KB</a>}
                    {lastMine?.id === m.id && delivered && <span className="text-[11px] text-ink-3">{seen ? "Read" : "Delivered"} · {clockOf(seen ? marks.othersReadTo! : delivered, tz)}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line-2 px-4 md:px-7 py-4 grid gap-3">
        <Composer gate={gate()} action={sendAction} hidden={{ conversationId: t.id }} file />
      </div>

      <div className="border-t border-line-2 px-5 md:px-7 py-4 grid gap-3 [&_details>summary::-webkit-details-marker]:hidden">
        <ActForm gate={gate()} action={reportConversationAction} submit="Report" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0">
          <input type="hidden" name="conversationId" value={t.id} />
          <Input name="reason" placeholder="why" className="py-1.5 max-w-[260px]" required aria-label="Reason for the report" />
        </ActForm>
        {t.kind === "direct" && others.length === 1 && (
          <details className="group rounded-[20px] bg-brand-soft p-4">
            <summary className="cursor-pointer list-none inline-flex items-center min-h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold">Cut a job from this</summary>
            <p className="text-[13px] text-ink-2 mt-3">Turn this into a job: it posts like any other job and offers it to {others[0]!.name} directly, with the terms carried across.</p>
            <ActForm gate={gate()} action={toJobAction} submit="Post it" tone="dark" className="mt-3 grid md:grid-cols-2 gap-3">
              <input type="hidden" name="conversationId" value={t.id} />
              <Field label="Title"><Input name="title" required maxLength={160} /></Field>
              <Field label="Field"><Select name="fieldId">{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
              <Field label="Price"><Input name="price" inputMode="decimal" required /></Field>
              <Field label="Currency"><Select name="currency" defaultValue="GBP">{["GBP", "EUR", "USD", "USDC"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>
              <Field label="What done means"><Input name="criteria" placeholder="One criterion" /></Field>
            </ActForm>
          </details>
        )}
      </div>
    </section>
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
  return (
    <ActForm gate={gate} action={action} submit="Send" tone="brand" className="flex flex-wrap items-end gap-2 [&>div]:mt-0">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <textarea name="body" rows={2} maxLength={4000} required={required} aria-label="Message" placeholder="Write a message"
        className="flex-1 min-w-[200px] min-h-12 max-h-48 rounded-[24px] bg-sunk px-4 py-3 text-[14px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand resize-y" />
      {file && (
        <label className="order-last basis-full flex items-center gap-2 flex-wrap text-[12px] text-ink-3">
          <span>Attach a file (PDF, PNG, JPEG, WebP; 10 MB)</span>
          <input type="file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="text-[12.5px] min-w-0 max-w-full" />
        </label>
      )}
    </ActForm>
  );
}
