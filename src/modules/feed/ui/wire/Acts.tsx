"use client";
// The acts under a post on the list open in place, as pantara1's do: reply, quote and offer each a small icon that opens its form
// under the row, one at a time, so answering a post never leaves the feed. The forms themselves are the server's, passed in.
import { createContext, useContext, useState } from "react";

const Open = createContext<{ open: string | null; set: (id: string | null) => void }>({ open: null, set: () => {} });

export function ActRow({ children }: { children: React.ReactNode }) {
  const [open, set] = useState<string | null>(null);
  return <Open.Provider value={{ open, set }}>{children}</Open.Provider>;
}

/** The open one keeps its colour and its halo (wire-depth.css reads aria-expanded), so the row says which form is under it. */
export function ActToggle({ id, label, className, children }: { id: string; label: string; className?: string; children: React.ReactNode }) {
  const { open, set } = useContext(Open);
  const on = open === id;
  // opening it puts the cursor in its box, so Reply is ready to type into (call 2026-11-29, 24:15: "nothing happens when I click respond")
  const toggle = () => { set(on ? null : id); if (!on) requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`act-${id}`)?.querySelector<HTMLElement>("textarea, input:not([type=hidden])")?.focus({ preventScroll: true }))); };
  return <button type="button" aria-label={label} title={label} aria-expanded={on} aria-controls={`act-${id}`} onClick={toggle} className={className}>{children}</button>;
}

/** Reply on a post's own page: brings its reply box to the middle of the screen with the cursor in it; without script, the link still jumps there. */
export function ReplyJump({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  const go = (e: React.MouseEvent) => {
    const box = document.querySelector<HTMLTextAreaElement>("#reply textarea");
    if (!box) return;
    e.preventDefault();
    box.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    box.focus({ preventScroll: true });
  };
  return <a href="#reply" aria-label={label} onClick={go} className={className}>{children}</a>;
}

/** Kept mounted while shut, so a half-written reply survives opening the quote and coming back. A click inside it never opens the thread.
 *  It opens to its height and folds back (wire-depth.css .act-fold; user 2026-11-27: "smooth"); shut, it is hidden from the eye, the
 *  keyboard and a screen reader alike (visibility, once folded), as the hidden attribute did. */
export function ActPanel({ id, bare = false, children }: { /** unique on the page: the post's id and the act */ id: string; /** no frame of its own: what it holds is one (the quote's box) */ bare?: boolean; children: React.ReactNode }) {
  const { open } = useContext(Open);
  return (
    <div className="act-fold" data-open={open === id || undefined}>
      {/* the fold clips what it holds; 8px of room at the sides and a little above keep a focused field's ring whole (user 2026-11-27: "the
          highlight is hidden"), with the content where it was */}
      <div className="min-h-0 overflow-hidden -mx-2 px-2">
        <div id={`act-${id}`} data-nonav className={`act-panel mt-1.5 mb-2 grid gap-2 min-w-0 ${bare ? "" : "rounded-[16px] border border-line p-3 transition-colors focus-within:border-[color:var(--color-ink-3)]"}`}>{children}</div>
      </div>
    </div>
  );
}
