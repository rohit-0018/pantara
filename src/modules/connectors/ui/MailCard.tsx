"use client";
// A mail gmail_send drafted: every field editable, sent only by the member's press (client chat 2026-12-02).
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { sendMailAction } from "@/app/_actions/connectors";
import type { Part } from "@/core/agent/turns";
import { useDraft, setDraft } from "./mailDraft";

export function MailCard({ m, onSent, bare }: { m: Extract<Part, { type: "mail" }>; onSent?: () => void; /** in the panel beside the chat, under its own head */ bare?: boolean }) {
  const d = useDraft(m);
  const set = (k: "to" | "subject" | "body") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(m.id, { [k]: e.target.value });
  return (
    <section aria-label="Draft mail" className={bare ? "grid gap-3" : "justify-self-stretch max-w-[640px] rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3.5 grid gap-3"}>
      {!bare && <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <b className="text-[14px] font-semibold">Draft mail</b>
        <span className="text-[12px] text-ink-3 break-all">From {m.from}</span>
      </div>}
      {d.sent ? <p role="status" className="rounded-[12px] px-3 py-2 text-[13px]" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>{d.sent}</p> : <>
        {m.unasked.length > 0 && <p role="note" className="rounded-[12px] px-3 py-2 text-[12.5px]" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>
          You did not type {m.unasked.join(", ")}. Check it is someone you mean to write to before you send.</p>}
        <ActForm action={sendMailAction} submit="Send" tone="brand" className="grid gap-3" onDone={(o) => { if (o.ok) { setDraft(m.id, { sent: o.says }); onSent?.(); } }}>
          <input type="hidden" name="draftId" value={m.id} />
          <Field label="To" hint="Separate addresses with commas."><Input name="to" value={d.to} onChange={set("to")} maxLength={2600} required autoComplete="off" /></Field>
          <Field label="Subject"><Input name="subject" value={d.subject} onChange={set("subject")} maxLength={200} required /></Field>
          <Field label="Message"><Textarea name="body" value={d.body} onChange={set("body")} maxLength={20_000} required rows={8} /></Field>
          {m.drive?.map((f) => (
            <label key={f.id} className="flex items-start gap-2 text-[13px] text-ink-2 min-h-11 md:min-h-0">
              <input type="checkbox" name="share" value={f.id} checked={!d.unshared.includes(f.id)} onChange={(e) => setDraft(m.id, { unshared: e.target.checked ? d.unshared.filter((x) => x !== f.id) : [...d.unshared, f.id] })} className="mt-0.5 size-4 accent-[var(--color-brand)]" />
              <span>Share the {f.as === "doc" ? "Doc" : "file"} with them (can view)<span className="block text-[12px] text-ink-3 break-all">{f.name}</span></span>
            </label>
          ))}
          <p className="text-[12px] text-ink-3">Plain text, from your own Gmail. Nothing is sent until you press Send.</p>
        </ActForm>
      </>}
    </section>
  );
}
