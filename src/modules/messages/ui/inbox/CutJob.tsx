"use client";
// "Cut a job from this" and "Book a call" (prototype InboxView): the control sits in the thread's header and its panel opens under it, so the
// open panel is shared between two places in the pane, one at a time. The panel's form is the server's (ThreadPane), passed in as children.
import { createContext, useContext, useState } from "react";

const Open = createContext<[string | null, (v: string | null) => void]>([null, () => {}]);

export function CutScope({ children }: { children: React.ReactNode }) {
  const [on, set] = useState<string | null>(null);
  return <Open.Provider value={[on, set]}>{children}</Open.Provider>;
}

export function CutButton({ panel = "cut-job", children = "Cut a job from this", dark = true }: { panel?: string; children?: React.ReactNode; dark?: boolean }) {
  const [on, set] = useContext(Open);
  return (
    <button type="button" aria-expanded={on === panel} aria-controls={panel} onClick={() => set(on === panel ? null : panel)}
      className={dark ? "inline-flex items-center min-h-10 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold whitespace-nowrap hover:opacity-90" : "inline-flex items-center min-h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold whitespace-nowrap hover:bg-line"}>{children}</button>
  );
}

export function CutPanel({ panel = "cut-job", children }: { panel?: string; children: React.ReactNode }) {
  const [on] = useContext(Open);
  // kept mounted and hidden, not unmounted: a half-filled draft survives "Not now" and coming back
  return <div id={panel} hidden={on !== panel} className="border-t border-line-2 px-5 md:px-7 py-4">{children}</div>;
}

export function CutClose() {
  const [, set] = useContext(Open);
  return <button type="button" onClick={() => set(null)} className="inline-flex items-center min-h-10 px-4 rounded-full bg-surface text-ink text-[13.5px] font-semibold hover:bg-line">Not now</button>;
}
