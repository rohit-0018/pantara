"use client";
// Draft a message (design/42 C7): Pantara AI writes one for the chosen channel; the member reads it, copies it or takes it to the reply box.
// Nothing is sent from here. Said as a draft, with who wrote it (the AI, or the rules when no model is on).
import { useState, useTransition } from "react";
import { draftAction } from "@/app/_actions/crm";
import { CHANNEL_NAME, type EventChannel } from "../schema";

export const USE_DRAFT = "crm:use-draft";

export function DraftPanel({ contactId, channels, initial, compact = false }: { contactId: string; channels: EventChannel[]; initial?: EventChannel | null; compact?: boolean }) {
  const [channel, setChannel] = useState<EventChannel>(initial && channels.includes(initial) ? initial : channels[0] ?? "pantara");
  const [aim, setAim] = useState("");
  const [out, setOut] = useState<{ text: string; by: "ai" | "rules" } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();
  const ask = () => start(async () => { setErr(null); setCopied(false); const r = await draftAction({ contactId, channel, aim }); if (r.ok) setOut({ text: r.text, by: r.by }); else setErr(r.says); });
  const copy = async () => { if (!out) return; try { await navigator.clipboard.writeText(out.text); setCopied(true); } catch { setErr("Copying was blocked by the browser: select the text and copy it."); } };
  const use = () => out && window.dispatchEvent(new CustomEvent(USE_DRAFT, { detail: { contactId, channel, text: out.text } }));
  return (
    <div className="grid gap-3">
      <div className={`grid gap-2 ${compact ? "" : "sm:grid-cols-[180px_minmax(0,1fr)]"}`}>
        <label className="crm-field">For
          <select className="crm-input" value={channel} onChange={(e) => setChannel(e.target.value as EventChannel)}>
            {channels.map((c) => <option key={c} value={c}>{CHANNEL_NAME[c]}</option>)}
          </select>
        </label>
        {!compact && <label className="crm-field">What you want from it (optional)
          <input className="crm-input" value={aim} maxLength={300} onChange={(e) => setAim(e.target.value)} placeholder="An intro to their head of supply" />
        </label>}
      </div>
      <div className="flex gap-2 flex-wrap">
        <button type="button" className="crm-btn crm-btn-brand" onClick={ask} disabled={busy}>{busy ? "Writing…" : out ? "Write another" : "Draft a message"}</button>
      </div>
      <div aria-live="polite" className="grid gap-2">
        {err && <p className="text-[13.5px] text-[color:var(--color-disputed)]">{err}</p>}
        {out && (
          <div className="grid gap-2">
            <textarea className="crm-input text-[14px]" rows={compact ? 5 : 6} value={out.text} onChange={(e) => setOut({ ...out, text: e.target.value })} aria-label="The draft" />
            <div className="flex items-center gap-2 flex-wrap">
              <button type="button" className="crm-btn crm-btn-line" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
              {!compact && <button type="button" className="crm-btn crm-btn-line" onClick={use}>Put it in the reply</button>}
              <span className="text-[12.5px] text-ink-3">{out.by === "ai" ? "A draft by Pantara AI: read it before you send it." : "A plain draft: no AI model is on here."}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
