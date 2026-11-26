"use client";
// "Cut a job from this" and "Book a call" (prototype InboxView): the controls sit in the thread's head and their panel opens under it, so the
// open panel is shared between two places in the pane, one at a time. The panel's form is the server's (ThreadPane), passed in as children.
import { createContext, useContext, useState } from "react";
import { iconBtn } from "./marks";

const Open = createContext<[string | null, (v: string | null) => void]>([null, () => {}]);

export function CutScope({ children }: { children: React.ReactNode }) {
  const [on, set] = useState<string | null>(null);
  return <Open.Provider value={[on, set]}>{children}</Open.Provider>;
}

/** `icon`: a round head button whose name is `label` (Book a call); otherwise the brand-tinted pill with its words (Cut a job). */
export function CutButton({ panel = "cut-job", children = "Cut a job from this", label, icon = false }: { panel?: string; children?: React.ReactNode; /** the name, when the drawn words are shorter or an icon */ label?: string; icon?: boolean }) {
  const [on, set] = useContext(Open);
  const open = on === panel;
  return (
    <button type="button" aria-expanded={open} aria-controls={panel} aria-label={label} title={label} onClick={() => set(open ? null : panel)}
      className={icon ? `${iconBtn} ${open ? "bg-[color:var(--tint-brand)] text-ink" : ""}` : "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-brand-soft text-brand-ink text-[13.5px] font-semibold whitespace-nowrap hover:shadow-[inset_0_0_0_1.5px_var(--color-brand)] aria-expanded:shadow-[inset_0_0_0_1.5px_var(--color-brand)] transition-shadow duration-150 cursor-pointer"}>{children}</button>
  );
}

export function CutPanel({ panel = "cut-job", children }: { panel?: string; children: React.ReactNode }) {
  const [on] = useContext(Open);
  // kept mounted and hidden, not unmounted: a half-filled draft survives "Not now" and coming back. Scrolls in itself, so a long form
  // never squeezes the thread under it to nothing in a pane as tall as the window
  return <div id={panel} hidden={on !== panel} className="ib-menu shrink-0 border-b border-line-2 px-4 md:px-5 py-4 max-h-[min(60dvh,580px)] overflow-y-auto overscroll-contain">{children}</div>;
}

export function CutClose() {
  const [, set] = useContext(Open);
  return <button type="button" onClick={() => set(null)} className="inline-flex items-center min-h-10 px-4 rounded-full text-ink text-[13.5px] font-semibold shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-[color:var(--tint-brand)] cursor-pointer">Not now</button>;
}
