"use client";
// A post x_post drafted for the member's own X, or a reply to a post: the words editable, posted only by the member's press (client 2026-12-13).
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea } from "@/ui/prim";
import { postXAction } from "@/app/_actions/connectors";
import type { Part } from "@/core/agent/turns";

const MAX = 280;

export function PostCard({ m }: { m: Extract<Part, { type: "post" }> }) {
  const [text, setText] = useState(m.text);
  const [done, setDone] = useState<{ says: string; href?: string } | null>(m.sent ? { says: m.replyTo ? "Your reply is on X." : "Posted on X." } : null);
  const left = MAX - text.length;
  return (
    <section aria-label={m.replyTo ? "Draft X reply" : "Draft X post"} className="justify-self-stretch max-w-[640px] rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3.5 grid gap-3">
      <b className="text-[14px] font-semibold">{m.replyTo ? `Draft reply to ${m.replyTo.who || "a post"} on X` : "Draft X post"}</b>
      {m.replyTo && <blockquote className="rounded-[12px] bg-sunk px-3 py-2 text-[12.5px] text-ink-2 [overflow-wrap:anywhere]">{m.replyTo.text}</blockquote>}
      {done ? (
        <p role="status" className="rounded-[12px] px-3 py-2 text-[13px]" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>
          {done.says}{done.href && <> <a href={done.href} target="_blank" rel="noopener noreferrer" className="font-semibold underline">See it on X</a></>}
        </p>
      ) : (
        <ActForm action={postXAction} submit="Post" tone="brand" className="grid gap-3" follow={false} onDone={(o) => { if (o.ok) setDone({ says: o.says, ...(o.href && { href: o.href }) }); }}>
          <input type="hidden" name="draftId" value={m.id} />
          {m.replyTo && <input type="hidden" name="replyTo" value={m.replyTo.id} />}
          <Field label="Post"><Textarea name="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX} required rows={4} /></Field>
          <p className="flex justify-between gap-3 text-[12px] text-ink-3"><span>From your own X. Nothing is posted until you press Post.</span><span aria-live="polite" className={`tabular-nums ${left < 20 ? "text-disputed-deep" : ""}`}>{left} left</span></p>
        </ActForm>
      )}
    </section>
  );
}
