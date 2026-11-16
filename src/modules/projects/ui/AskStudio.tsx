"use client";
// The project page's box: what is typed opens the project in the Studio and is sent there once, as the member's own message.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";

/** Read once by the Studio's project home (StudioChat), then dropped, so a reload never sends it twice. */
export const ASK_KEY = "pantara.studio.ask";

export function AskStudio({ projectId, title }: { projectId: string; title: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const go = () => {
    const t = text.trim();
    if (t.length < 2) return;
    try { sessionStorage.setItem(ASK_KEY, JSON.stringify({ projectId, text: t })); } catch { /* a private window: the box opens empty */ }
    router.push(`/studio?project=${projectId}`);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); go(); }} className="group flex items-center gap-2.5 h-12 rounded-full border border-line bg-paper pl-4 pr-1.5 transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-brand focus-within:bg-surface focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_14%,transparent)]">
      <Mark size={16} className="shrink-0 text-ink-3 group-focus-within:text-brand" />
      <label htmlFor="ask-studio" className="sr-only">Ask the Studio about {title}</label>
      <input id="ask-studio" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} autoComplete="off" style={{ outline: "none" }}
        placeholder="Ask the Studio: how it is moving, what to change, what to post next"
        className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink outline-none placeholder:text-ink-3 truncate" />
      <button type="submit" disabled={text.trim().length < 2} aria-label="Ask" className="btn-depth pj-press shrink-0 size-9 rounded-full grid place-items-center bg-brand text-paper hover:bg-brand-hi disabled:bg-sunk disabled:text-ink-4"><Icon name="arrow" size={16} /></button>
    </form>
  );
}
