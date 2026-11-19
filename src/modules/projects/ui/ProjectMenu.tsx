"use client";
// The head's ⋯ menu: Edit details (opens the Overview tab's form) and Delete project (two presses, as everywhere).
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DeleteProject } from "@/modules/agent/ui/DeleteProject";

export function ProjectMenu({ projectId, title }: { projectId: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const tab = useSearchParams()?.get("tab");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector<HTMLElement>("button")?.focus(); } };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  useEffect(() => { // once the Overview tab is open (PageTabs follows ?tab=), its form opens
    if (!editing || tab !== "overview") return;
    requestAnimationFrame(() => {
      setEditing(false);
      const d = document.getElementById("edit-details") as HTMLDetailsElement | null;
      if (!d) return;
      d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); d.querySelector<HTMLElement>("input:not([type=hidden]),textarea,select")?.focus({ preventScroll: true });
    });
  }, [editing, tab]);
  const edit = () => {
    setOpen(false); setEditing(true);
    const u = new URL(window.location.href); u.searchParams.set("tab", "overview"); window.history.replaceState(window.history.state, "", u);
  };
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} aria-label="More for this project" onClick={() => setOpen(!open)}
        className="btn-depth size-9 rounded-full border border-line bg-surface grid place-items-center text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor"><circle cx="3" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="13" cy="8" r="1.4" /></svg>
      </button>
      {open && (
        <div aria-label="Project" role="group" className="pj-pop absolute right-0 top-11 z-30 w-[min(280px,calc(100vw-2rem))] rounded-[16px] border border-line bg-surface p-1.5 grid gap-0.5 shadow-[var(--lift-2)]">
          <button type="button" autoFocus onClick={edit} className="h-10 px-3 rounded-[11px] text-left text-[13.5px] font-semibold text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink">Edit details</button>
          <div className="h-px bg-line mx-2 my-0.5" />
          <div className="[&>button]:w-full [&>button]:justify-start [&>button]:border-0 [&>button]:h-10 [&>button]:rounded-[11px] [&>button]:bg-transparent [&>button]:hover:bg-disputed-room"><DeleteProject projectId={projectId} title={title} variant="button" to="/projects" panelClass="w-full" /></div>
        </div>
      )}
    </div>
  );
}
