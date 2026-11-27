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
  return <button type="button" aria-label={label} title={label} aria-expanded={on} aria-controls={`act-${id}`} onClick={() => set(on ? null : id)} className={className}>{children}</button>;
}

/** Kept mounted while shut, so a half-written reply survives opening the quote and coming back. A click inside it never opens the thread. */
export function ActPanel({ id, children }: { /** unique on the page: the post's id and the act */ id: string; children: React.ReactNode }) {
  const { open } = useContext(Open);
  return <div id={`act-${id}`} hidden={open !== id} data-nonav className="mt-1 mb-2 rounded-[16px] border border-line p-3 grid gap-2 min-w-0 transition-colors focus-within:border-[color:var(--color-ink-3)]">{children}</div>;
}
