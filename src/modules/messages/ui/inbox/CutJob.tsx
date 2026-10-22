"use client";
// "Cut a job from this" (prototype InboxView): the dark control sits in the thread's header and the confirm panel opens under it, so the
// open/closed state is shared between two places in the pane. The panel's form is the server's (ThreadPane), passed in as children.
import { createContext, useContext, useState } from "react";

const Open = createContext<[boolean, (v: boolean) => void]>([false, () => {}]);

export function CutScope({ children }: { children: React.ReactNode }) {
  const [on, set] = useState(false);
  return <Open.Provider value={[on, set]}>{children}</Open.Provider>;
}

export function CutButton() {
  const [on, set] = useContext(Open);
  return (
    <button type="button" aria-expanded={on} aria-controls="cut-job" onClick={() => set(!on)}
      className="inline-flex items-center min-h-10 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold whitespace-nowrap hover:opacity-90">Cut a job from this</button>
  );
}

export function CutPanel({ children }: { children: React.ReactNode }) {
  const [on] = useContext(Open);
  // kept mounted and hidden, not unmounted: a half-filled draft survives "Not now" and coming back
  return <div id="cut-job" hidden={!on} className="border-t border-line-2 px-5 md:px-7 py-4">{children}</div>;
}

export function CutClose() {
  const [, set] = useContext(Open);
  return <button type="button" onClick={() => set(false)} className="inline-flex items-center min-h-10 px-4 rounded-full bg-surface text-ink text-[13.5px] font-semibold hover:bg-line">Not now</button>;
}
