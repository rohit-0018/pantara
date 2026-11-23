"use client";
// The project's chat (Kirill, 2026-11-22: the next steps live in the project's chat): what is typed, or a suggested next step pressed,
// opens the project in the Studio and is sent there once, as the member's own message.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";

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
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand" />
                <span className="min-w-0 flex-1">{s}</span>
                <span aria-hidden className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-ink motion-reduce:transition-none"><Icon name="arrow" size={14} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => { e.preventDefault(); go(text); }} className="rounded-[14px] border border-line bg-sunk px-3 pt-2.5 pb-2 grid gap-1.5 transition-colors focus-within:border-[color-mix(in_srgb,var(--color-brand)_60%,transparent)]">
        <label htmlFor="ask-studio" className="sr-only">Ask the Studio about {title}</label>
        <textarea id="ask-studio" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(text); } }} rows={2} maxLength={4000}
          placeholder="Ask about this project" className="w-full resize-none bg-transparent text-[14px] leading-[1.5] text-ink outline-none placeholder:text-ink-3" />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11.5px] text-ink-3">Opens in the Studio</span>
          <button type="submit" disabled={text.trim().length < 2} aria-label="Ask" className="group shrink-0 size-8 rounded-full grid place-items-center bg-brand text-[#1b1420] cursor-pointer hover:bg-brand-lo disabled:bg-surface disabled:text-ink-3 disabled:cursor-not-allowed">
            <span className="transition-transform duration-200 group-hover:translate-x-0.5 group-disabled:translate-x-0 motion-reduce:transition-none"><Icon name="arrow" size={15} /></span>
          </button>
        </div>
      </form>
    </div>
  );
}
