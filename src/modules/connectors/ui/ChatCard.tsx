"use client";
// A reply telegram_reply drafted: the words editable, sent only by the member's press (client 2026-12-12). One card for any chat app the
// member connects; Telegram is the first.
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea } from "@/ui/prim";
import { sendTelegramAction } from "@/app/_actions/connectors";
import type { Part } from "@/core/agent/turns";

const APP = { telegram: "Telegram" } as const;

export function ChatCard({ m }: { m: Extract<Part, { type: "chat" }> }) {
  const [text, setText] = useState(m.text);
  const [sent, setSent] = useState<string | null>(m.sent ? `Sent to ${m.to} on ${APP[m.app]}.` : null);
  return (
    <section aria-label={`Draft ${APP[m.app]} message`} className="justify-self-stretch max-w-[640px] rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3.5 grid gap-3">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <b className="text-[14px] font-semibold">Draft {APP[m.app]} message</b>
        <span className="text-[12px] text-ink-3 break-all">To {m.to}</span>
      </div>
      {sent ? <p role="status" className="rounded-[12px] px-3 py-2 text-[13px]" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>{sent}</p> : (
        <ActForm action={sendTelegramAction} submit="Send" tone="brand" className="grid gap-3" follow={false} onDone={(o) => { if (o.ok) setSent(o.says); }}>
          <input type="hidden" name="draftId" value={m.id} />
          <input type="hidden" name="chatId" value={m.chatId} />
          <Field label="Message"><Textarea name="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={4096} required rows={5} /></Field>
          <p className="text-[12px] text-ink-3">From your own {APP[m.app]}. Nothing is sent until you press Send.</p>
        </ActForm>
      )}
    </section>
  );
}
