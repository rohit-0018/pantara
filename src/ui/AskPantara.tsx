"use client";
// One chat, on every page (Checklist 33): the door in the bar to the Pantara AI chat (the Dock, which is the Studio itself), asked from the
// page it is on. On a page that has the Studio already (the Studio, a project's column) it goes to that box instead (Dock.tsx).
import { OPEN_ASSISTANT } from "./assistant-event";
import { Icon } from "./icons";

export function AskPantara() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT))} aria-label="Ask Pantara AI about this page"
      className="tap-44 max-sm:w-11 max-sm:justify-center max-sm:px-0 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12.5px] font-semibold text-brand-ink hover:bg-brand hover:text-[#1b1420] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-safe:transition-colors">
      <Icon name="ask" size={15} /><span className="max-sm:hidden">Ask Pantara AI</span>
    </button>
  );
}
