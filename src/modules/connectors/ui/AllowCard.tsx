"use client";
// Asked before reading an app the member set to "Ask first" (client 2026-12-12: connectors as in Claude): Allow in this chat, Always allow,
// or Don't allow. An answer goes on with the conversation as the member's next words, so Pantara AI picks up where it stopped.
import { useState, useTransition } from "react";
import { allowConnectorReadAction } from "@/app/_actions/connectors";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import type { Part } from "@/core/agent/turns";

const NAME = { gmail: "Gmail", telegram: "Telegram", x: "X", whatsapp: "WhatsApp" } as const;
const btn = "tap-44 inline-flex items-center h-9 px-3.5 rounded-full text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60";

export function AllowCard({ m, threadId, live }: { m: Extract<Part, { type: "allow" }>; threadId: string | null; /** the newest answer: an older card only says what was chosen */ live?: boolean }) {
  const name = NAME[m.app];
  const [said, setSaid] = useState<string | null>(m.allowed ? `Allowed to read ${name} in this conversation.` : null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const say = (words: string) => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: words }));
  const allow = (always: boolean) => start(async () => {
    if (!threadId) return;
    const o = await allowConnectorReadAction(m.app, threadId, always);
    if (!o.ok) { setErr(o.says); return; }
    setSaid(o.says); say(`Go on: you may read my ${name}.`);
  });
  return (
    <section aria-label={`Allow reading ${name}`} className="justify-self-stretch max-w-[640px] rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3.5 grid gap-2.5">
      <p className="text-[14px]"><b className="font-semibold">Pantara AI wants to read your {name}</b> to answer this. You chose to be asked first.</p>
      {said ? <p role="status" className="text-[13px] text-ink-2">{said}</p> : live === false ? <p className="text-[13px] text-ink-3">Not answered.</p> : (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending || !threadId} onClick={() => allow(false)} className={`${btn} bg-brand text-[#1b1420]`}>Allow in this chat</button>
          <button type="button" disabled={pending || !threadId} onClick={() => allow(true)} className={`${btn} border border-line bg-surface hover:bg-sunk`}>Always allow</button>
          <button type="button" disabled={pending} onClick={() => { setSaid(`Not allowed: Pantara AI goes on without your ${name}.`); say(`Don't read my ${name}; go on without it.`); }} className={`${btn} text-ink-2 hover:bg-sunk`}>Don&rsquo;t allow</button>
        </div>
      )}
      {err && <p role="alert" className="text-[12.5px] text-disputed-deep">{err}</p>}
    </section>
  );
}
