"use client";
// A message telegram_reply, x_dm or whatsapp_reply drafted: the words editable, sent only by the member's press (client 2026-12-12, X 2026-12-13). One card
// for every chat app the member connects.
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea } from "@/ui/prim";
import { sendTelegramAction, sendXDmAction, sendWhatsAppAction } from "@/app/_actions/connectors";
import type { Part } from "@/core/agent/turns";

const APP = { telegram: { name: "Telegram", max: 4096, send: sendTelegramAction }, x: { name: "X", max: 10_000, send: sendXDmAction }, whatsapp: { name: "WhatsApp", max: 4096, send: sendWhatsAppAction } } as const;

export function ChatCard({ m }: { m: Extract<Part, { type: "chat" }> }) {
  const app = APP[m.app];
  const [text, setText] = useState(m.text);
  const [sent, setSent] = useState<string | null>(m.sent ? `Sent to ${m.to} on ${app.name}.` : null);
  return (
    <section aria-label={`Draft ${app.name} message`} className="justify-self-stretch max-w-[640px] rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3.5 grid gap-3">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <b className="text-[14px] font-semibold">Draft {app.name} message</b>
        <span className="text-[12px] text-ink-3 break-all">To {m.to}</span>
      </div>
      {m.unasked && !sent && <p className="rounded-[12px] px-3 py-2 text-[12.5px] bg-delivered-room text-disputed-deep">You did not name {m.to} yourself. Check it is the right person before you send.</p>}
      {sent ? <p role="status" className="rounded-[12px] px-3 py-2 text-[13px]" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>{sent}</p> : (
        <ActForm action={app.send} submit="Send" tone="brand" className="grid gap-3" follow={false} onDone={(o) => { if (o.ok) setSent(o.says); }}>
          <input type="hidden" name="draftId" value={m.id} />
          <input type="hidden" name="chatId" value={m.chatId} />
          <input type="hidden" name="to" value={m.to} />
          <Field label="Message"><Textarea name="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={app.max} required rows={5} /></Field>
          <p className="text-[12px] text-ink-3">From your own {app.name}. Nothing is sent until you press Send.</p>
        </ActForm>
      )}
    </section>
  );
}
