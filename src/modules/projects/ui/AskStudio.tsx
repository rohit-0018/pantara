"use client";
// The project page's box: what is typed opens the project in the Studio and is sent there once, as the member's own message.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";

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
    <form onSubmit={(e) => { e.preventDefault(); go(); }} className="composer">
      <div className="relative rounded-[21px] bg-surface px-4 pt-3 pb-2.5 grid gap-2">
        <label htmlFor="ask-studio" className="sr-only">Ask the Studio about {title}</label>
        <textarea id="ask-studio" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); } }} rows={2} maxLength={4000}
          placeholder={`Ask the Studio about ${title}: how it is moving, what to change, what to post next`} style={{ outline: "none" }}
          className="w-full resize-none bg-transparent text-[15px] leading-[1.5] text-ink outline-none placeholder:text-ink-3" />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] text-ink-3">Opens a new conversation about this project in the Studio</span>
          <button type="submit" disabled={text.trim().length < 2} aria-label="Ask" className="btn-depth shrink-0 w-9 h-9 rounded-full grid place-items-center bg-brand text-paper hover:bg-brand-hi disabled:bg-sunk disabled:text-ink-3"><Icon name="arrow" size={16} /></button>
        </div>
      </div>
    </form>
  );
}
