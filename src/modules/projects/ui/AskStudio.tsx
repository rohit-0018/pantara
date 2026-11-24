"use client";
// The project's chat (Kirill, 2026-11-22: the next steps live in the project's chat): what is typed, or a suggested next step pressed,
// opens the project in the Studio and is sent there once, as the member's own message.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { ChatBox } from "@/modules/agent/ui/ChatBox";

/** Read once by the Studio's project home (StudioChat), then dropped, so a reload never sends it twice. */
export const ASK_KEY = "pantara.studio.ask";

export function AskStudio({ projectId, title, suggestions = [] }: { projectId: string; title: string; /** next steps said from the project's state */ suggestions?: string[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const go = (said: string) => {
    const t = said.trim();
    if (t.length < 2) return;
    try { sessionStorage.setItem(ASK_KEY, JSON.stringify({ projectId, text: t })); } catch { /* a private window: the box opens empty */ }
    router.push(`/studio?project=${projectId}`);
  };
  return (
    <div className="grid gap-2.5">
      {suggestions.length > 0 && (
        <ul aria-label="Suggested next steps" className="grid gap-1.5">
          {suggestions.map((s) => (
            <li key={s}>
              <button type="button" onClick={() => go(s)}
                className="group w-full flex items-center gap-2 text-left rounded-[12px] border border-line bg-surface px-3 py-2 text-[12.5px] font-semibold text-ink cursor-pointer transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--color-brand)_55%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                <span className="min-w-0 flex-1">{s}</span>
                <span aria-hidden className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-ink motion-reduce:transition-none"><Icon name="arrow" size={14} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* the Studio's own box, mic and all (user 2026-11-24: one chat box everywhere) */}
      <ChatBox value={text} onChange={setText} onSend={() => go(text)} label={`Ask the Studio about ${title}`} placeholder="Ask about this project" left="Opens in the Studio" sendLabel="Ask" />
    </div>
  );
}
