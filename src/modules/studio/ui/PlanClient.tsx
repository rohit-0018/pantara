"use client";
// The plan page's few client parts: the form the title and the Map's buttons reach by id, the title edited in the hero, and the tab hops.
import { useEffect, useRef } from "react";
import { Button } from "@/ui/prim";

export const PLAN_FORM = "plan-form";
export const OPEN_JOB = "plan-job-open";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Picks a PageTabs tab by its id (PageTabs keeps its own state, so this presses its button). */
export function openTab(id: string) {
  document.querySelector<HTMLButtonElement>(`[role="tab"][id$="-t-${id}"]`)?.click();
}

/** Inside the plan form: gives it its id and marks it `data-dirty` on the first edit or submit, so the save bar shows only when there is something to save. */
export function PlanFormWatch() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = mark.current?.closest("form");
    if (!form) return;
    form.id = PLAN_FORM;
    form.removeAttribute("data-dirty");
    const dirty = () => form.setAttribute("data-dirty", "");
    const edit = (e: Event) => { const t = e.target as HTMLInputElement | null; if (t?.form === form && !t.name?.startsWith("merge")) dirty(); };
    document.addEventListener("input", edit);
    document.addEventListener("change", edit);
    form.addEventListener("submit", dirty);
    return () => { document.removeEventListener("input", edit); document.removeEventListener("change", edit); form.removeEventListener("submit", dirty); };
  }, []);
  return <span ref={mark} hidden />;
}

/** The plan's name, edited where it is read; it is a field of the plan form and is saved with the rows. */
export function TitleField({ value, at }: { value: string; at: string }) {
  const el = useRef<HTMLTextAreaElement>(null);
  const fit = () => { const t = el.current; if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; } };
  useEffect(() => { fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit); }, []);
  return (
    <textarea ref={el} key={at} name="title" form={PLAN_FORM} defaultValue={value} rows={1} minLength={3} maxLength={160} required aria-label="Plan title" spellCheck
      onInput={fit} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
      className="pp-title font-display font-[800] tracking-[-0.035em] leading-[1.02] text-[22px] sm:text-[26px] md:text-[34px]" />
  );
}

/** The rail's way on: to the Post tab. */
export function PostJump({ children }: { children: React.ReactNode }) {
  return (
    <Button type="button" tone="brand" size="lg" className="w-full" onClick={() => { openTab("post"); document.getElementById("plan-tabs")?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }); }}>
      {children}
    </Button>
  );
}

/** A job number said elsewhere on the page (Insights): takes you to the Jobs tab with that job open. */
export function JobLink({ seq, children, className }: { seq: number; children: React.ReactNode; className?: string }) {
  const go = () => {
    openTab("jobs");
    window.dispatchEvent(new CustomEvent(OPEN_JOB, { detail: seq }));
    requestAnimationFrame(() => document.getElementById(`job-${seq}`)?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }));
  };
  return <button type="button" onClick={go} className={className ?? "text-left hover:text-ink hover:underline underline-offset-2"}>{children}</button>;
}

/** A link to #something inside a tab (the Studio's Insights link) opens that tab first. */
export function OpenHashTab() {
  useEffect(() => {
    const el = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    const panel = el?.closest<HTMLElement>('[role="tabpanel"]');
    const tab = panel?.getAttribute("aria-labelledby");
    if (!el || !tab) return;
    document.getElementById(tab)?.click();
    requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }, []);
  return null;
}
