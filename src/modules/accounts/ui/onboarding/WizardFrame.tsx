"use client";
// The questions after joining as one modal over the app (Rohit 2026-10-24): the page behind cannot be scrolled or tabbed into, Escape
// closes only when closing is allowed, and what was typed on a step survives a refresh (kept in this tab until the step is sent).
import { useEffect, useRef } from "react";
import "./wizard.css";

const KEY = (step: string) => `pantara:start:${step}`;
type Saved = Record<string, string | string[]>;

/** Every named field a person types or ticks, never a hidden one, a file or a password. */
function fieldsOf(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input[name], textarea[name], select[name]"))
    .filter((el) => !["hidden", "file", "password", "submit", "button"].includes((el as HTMLInputElement).type));
}

function read(root: HTMLElement): Saved {
  const out: Saved = {};
  for (const el of fieldsOf(root)) {
    const t = (el as HTMLInputElement).type;
    if (t === "checkbox") { const all = (out[el.name] as string[] | undefined) ?? []; if ((el as HTMLInputElement).checked) all.push(el.value); out[el.name] = all; }
    else if (t === "radio") { if ((el as HTMLInputElement).checked) out[el.name] = el.value; }
    else out[el.name] = el.value;
  }
  return out;
}

/** Puts a saved draft back the way typing does, so a field whose state follows its input (the "Something else" box) follows it too. */
function restore(root: HTMLElement, saved: Saved) {
  for (const el of fieldsOf(root)) {
    if (!(el.name in saved)) continue;
    const v = saved[el.name]!; const t = (el as HTMLInputElement).type;
    const prop = t === "checkbox" || t === "radio" ? "checked" : "value";
    const next = t === "checkbox" ? (v as string[]).includes(el.value) : t === "radio" ? v === el.value : (v as string);
    if ((el as unknown as Record<string, unknown>)[prop] === next) continue;
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), prop)?.set;
    if (setter) setter.call(el, next);
    el.dispatchEvent(new Event(prop === "checked" || el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  }
}

export function WizardFrame({ step, closable, closeHref, labelledBy, children }: { step: string; closable: boolean; /** where Escape goes when closing is allowed */ closeHref?: string; labelledBy: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // the page behind stays still while the wizard is open
  useEffect(() => {
    const was = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = was; };
  }, []);
  // a refresh in the middle of a step puts back what was typed; sending the step forgets it
  useEffect(() => {
    const root = ref.current; if (!root) return;
    try { const raw = sessionStorage.getItem(KEY(step)); if (raw) restore(root, JSON.parse(raw) as Saved); } catch { /* storage blocked: nothing to put back */ }
    const keep = () => { try { sessionStorage.setItem(KEY(step), JSON.stringify(read(root))); } catch { /* storage blocked */ } };
    const sent = () => { try { sessionStorage.removeItem(KEY(step)); } catch { /* storage blocked */ } };
    root.addEventListener("input", keep); root.addEventListener("change", keep); root.addEventListener("submit", sent);
    const first = root.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]), textarea, select, button");
    first?.focus({ preventScroll: true });
    return () => { root.removeEventListener("input", keep); root.removeEventListener("change", keep); root.removeEventListener("submit", sent); };
  }, [step]);
  // Tab stays inside the dialog; Escape leaves only when leaving is allowed
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); if (closable && closeHref) window.location.assign(closeHref); return; }
    if (e.key !== "Tab" || !ref.current) return;
    const all = Array.from(ref.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), textarea, select, [tabindex]:not([tabindex='-1'])")).filter((el) => el.offsetParent !== null);
    if (!all.length) return;
    const a = all[0]!, z = all[all.length - 1]!;
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  return (
    <div className="wiz-scrim fixed inset-0 z-[80] grid place-items-center overflow-y-auto p-3 sm:p-6" onKeyDown={onKey}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} className="wiz w-full max-w-[1040px] my-auto">
        {children}
      </div>
    </div>
  );
}
