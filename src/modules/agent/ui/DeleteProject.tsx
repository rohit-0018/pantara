"use client";
// Delete a project, in two presses (client call 2026-11-13): the first asks and says what stays, the second does it. Used on the project
// page, its card on the list and its row in the Studio sidebar. Refused (a job held, money held) it says why and the project stays.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteProjectAction } from "@/app/_actions/projects";
import { SAID_EVENT } from "@/ui/LastSaid";

const CONFIRM = "Delete this project? Its open jobs stay as single jobs, plans and conversations stay in the Studio, its documents are removed. Jobs somebody holds block it.";
const TRASH = <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2.5 4.5h11M6 4.5V3h4v1.5M4 4.5l.6 8.5h6.8l.6-8.5M6.7 7v4M9.3 7v4" /></svg>;

/** `icon` is the small trash button of a card or row; `button` is the labelled one of the page head. `after` runs once it is gone (default: refresh; `to` goes elsewhere). */
export function DeleteProject({ projectId, title, variant = "icon", to, after, className = "", panelClass = "" }: { projectId: string; title: string; variant?: "icon" | "button"; to?: string; after?: () => void; className?: string; panelClass?: string }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [says, setSays] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const done = () => !pending && start(async () => {
    const out = await deleteProjectAction(projectId).catch(() => null);
    if (!out?.ok) { setSays(out?.says ?? "That did not go through. Check your connection and try again."); return; }
    setArmed(false); window.dispatchEvent(new CustomEvent(SAID_EVENT, { detail: out.says }));
    if (after) after(); else if (to) router.push(to); else router.refresh();
  });
  const back = () => { setArmed(false); setSays(null); };
  if (armed) return (
    <span role="group" aria-label={`Delete ${title}?`} onKeyDown={(e) => { if (e.key === "Escape") back(); }} className={`grid gap-1.5 rounded-[10px] bg-sunk px-2.5 py-2 text-left ${panelClass}`}>
      <span className="text-[12.5px] text-ink">{CONFIRM}</span>
      {says && <span role="alert" className="text-[12.5px] font-semibold text-disputed-deep">{says}</span>}
      <span className="flex gap-1.5">
        <button type="button" autoFocus onClick={done} aria-disabled={pending || undefined} aria-busy={pending || undefined} className="h-7 px-3 rounded-full bg-disputed-deep text-paper text-[12px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">{pending ? "Deleting" : "Delete"}</button>
        <button type="button" onClick={back} className="btn-depth h-7 px-3 rounded-full border border-line bg-surface text-ink-2 text-[12px] font-semibold hover:text-ink">Keep it</button>
      </span>
    </span>
  );
  return variant === "button"
    ? <button type="button" onClick={() => setArmed(true)} className={`h-8 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-disputed-deep inline-flex items-center gap-1.5 transition-[border-color,scale] hover:border-disputed-deep/40 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${className}`}>{TRASH}Delete project</button>
    : <button type="button" onClick={() => setArmed(true)} aria-label={`Delete ${title}`} title="Delete project" className={`shrink-0 size-6 grid place-items-center rounded-md text-ink-3 hover:text-disputed-deep hover:bg-paper focus-visible:outline-2 focus-visible:outline-brand ${className}`}>{TRASH}</button>;
}
