"use client";
// One place to answer on any channel (design/42 C6; the client: "type a response in the portal, and the agent copies it to the channel it came
// in on"). The channel the last message came in on is picked first. Pantara sends through the inbox; another channel opens with the words in
// it (or, where a link cannot carry words, with them copied), and the reply is kept on the timeline. Pantara never sends outside itself.
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { replyAction } from "@/app/_actions/crm";
import { replyLink } from "../handles";
import { CHANNEL_NAME, type EventChannel } from "../schema";
import { USE_DRAFT } from "./DraftPanel";
import { ChannelMark } from "./marks";

export type Route = { channel: EventChannel; value: string | null };

export function ReplyBox({ contactId, name, routes, initial, toCompanyId }: { contactId: string; name: string; routes: Route[]; initial: EventChannel | null; toCompanyId: string | null }) {
  const first = routes.find((r) => r.channel === initial) ?? routes[0];
  const [channel, setChannel] = useState<EventChannel | null>(first?.channel ?? null);
  const [body, setBody] = useState("");
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  useEffect(() => {
    const take = (e: Event) => { const d = (e as CustomEvent<{ contactId: string; channel: EventChannel; text: string }>).detail; if (d.contactId !== contactId) return; setBody(d.text); if (routes.some((r) => r.channel === d.channel)) setChannel(d.channel); document.getElementById("crm-reply-body")?.focus(); };
    window.addEventListener(USE_DRAFT, take); return () => window.removeEventListener(USE_DRAFT, take);
  }, [contactId, routes]);
  if (!channel) return <p className="text-[14px] text-ink-2">Add an email, a phone, or a handle on any channel above, or link them to their company on Pantara, and you can reply from here.</p>;
  const route = routes.find((r) => r.channel === channel)!;
  const link = channel === "pantara" ? null : replyLink(channel, route.value, body);
  const send = () => {
    const text = body.trim(); if (!text) return;
    // a new tab is opened inside the press, or the browser blocks it; it is pointed at the channel once the reply is kept
    const tab = link && !link.href.startsWith("mailto:") ? window.open("", "_blank") : null;
    if (link && !link.carries) void navigator.clipboard?.writeText(text).catch(() => {});
    start(async () => {
      const r = await replyAction({ contactId, channel, body: text, toCompanyId });
      if (!r.ok) { tab?.close(); setSaid({ ok: false, text: r.says }); return; }
      if (link) { if (tab) { tab.opener = null; tab.location.href = link.href; } else window.location.href = link.href; }
      setSaid({ ok: true, text: channel === "pantara" ? `Sent to ${name} in your inbox.` : link?.carries ? `Kept on the timeline. ${CHANNEL_NAME[channel]} opened with your words in it: press send there.` : `Kept on the timeline and copied. ${CHANNEL_NAME[channel]} opened: paste it and send.` });
      setBody(""); router.refresh();
    });
  };
  return (
    <div className="grid gap-3" id="reply">
      <div role="radiogroup" aria-label="Reply on" className="flex gap-1.5 flex-wrap">
        {routes.map((r) => (
          <button key={r.channel} type="button" role="radio" aria-checked={channel === r.channel} onClick={() => setChannel(r.channel)} className="crm-mark pl-1.5 gap-1.5">
            <ChannelMark channel={r.channel} size={24} />{CHANNEL_NAME[r.channel]}{r.channel === initial && <span className="text-[11px] opacity-75">· wrote here</span>}
          </button>
        ))}
      </div>
      <label htmlFor="crm-reply-body" className="sr-only">Your reply to {name}</label>
      <textarea id="crm-reply-body" className="crm-input" rows={4} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Reply to ${name.split(/\s+/)[0]} on ${CHANNEL_NAME[channel]}`}
        onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); send(); } }} />
      <div className="flex items-center gap-3 flex-wrap">
        <button type="button" className="crm-btn crm-btn-brand" onClick={send} disabled={busy || !body.trim()}>{busy ? "Sending…" : channel === "pantara" ? "Send" : `Send on ${CHANNEL_NAME[channel]}`}</button>
        <span className="text-[12.5px] text-ink-3">{channel === "pantara" ? "Goes to their company's inbox on Pantara." : link?.carries ? `Opens ${CHANNEL_NAME[channel]} with your words in it.` : `Copies your words and opens ${CHANNEL_NAME[channel]}.`}</span>
      </div>
      <p aria-live="polite" className={`text-[13.5px] ${said?.ok === false ? "text-[color:var(--color-disputed)]" : "text-ink-2"}`}>{said?.text}</p>
    </div>
  );
}
