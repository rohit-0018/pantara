"use client";
// A form that runs a server action wrapping an act, prints exactly what the act said, and follows its href.
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { Button } from "./prim";
import { WhyNot } from "./WhyNot";
import { SAID_EVENT } from "./LastSaid";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "./FormCompany";
import { celebrate, sayLeft } from "./Toasts";

/** A v4 id for the form's op; crypto.randomUUID is missing outside a secure context (a LAN address over http). */
export function newOp(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6]! & 0x0f) | 0x40; b[8] = (b[8]! & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export type FormAction = (prev: Outcome | null, data: FormData) => Promise<Outcome>;
const FLEETING_MS = 4000;
const never = () => () => {};

/** An href on another site (Stripe's checkout), which the client router cannot fetch as a page of ours. */
export const leavesSite = (href: string) => /^https?:\/\//i.test(href) && typeof window !== "undefined" && new URL(href).origin !== window.location.origin;

export function ActForm({ action, children, submit, tone = "brand", className, follow = true, onDone, after, gate, keep = false, sayOnLeave = true, busy, confirm, fleeting = false, label, silent = false }: {
  action: FormAction; children: React.ReactNode; submit: string; tone?: "brand" | "dark" | "quiet" | "line" | "danger"; className?: string; follow?: boolean; onDone?: (o: Outcome) => void;
  /** Rendered after the primary button, so Enter in a field still submits the primary one. */ after?: React.ReactNode;
  /** From `allowed()`: when not ok the form is not drawn and the reason stands where it would be. */ gate?: { ok: true } | { ok: false; why: string };
  /** A settings form: after a save it goes on showing what was saved rather than the values it was drawn with. */ keep?: boolean;
  /** Off when the form is replaced because its sentence went stale (a corrected address): its last word must not outlive it. */ sayOnLeave?: boolean;
  /** What a slow act is doing, shown with the seconds counting while it runs (an assistant answer can take most of a minute, 25 T-18). */ busy?: string;
  /** A destructive act asks first (25 T-1, T-9, T-24, T-27): the first press says this sentence and turns the button into "Yes, …"; only
   *  the second press runs the act, and "Keep it" steps back. Never a browser confirm() dialog. */ confirm?: string;
  /** A toggle whose button reads the new state, or a save: its sentence clears after a moment (Differences 17). */ fleeting?: boolean;
  /** Drawn in the button in place of `submit`, which stays the button's name: an icon act with its count (the Wire's like). */ label?: React.ReactNode;
  /** An icon toggle whose own change is the feedback (mute, archive): a success is kept for a screen reader but not shown; a refusal shows. */ silent?: boolean;
}) {
  // React clears a form after every submit, refused or not; a refusal must not wipe what was typed (design/21: a failed sign-in
  // emptied the email, a refused post emptied the whole job), so the last submit's values are put back, never a password. With
  // `keep`, a saved form keeps showing what was saved too (a settings select snapped back to the old value until a reload).
  const sent = useRef<FormData | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // every submit carries an op id (24 L-18): a second submit queued behind the first (a double click before the button greys out) runs with
  // the same id and gets the first one's outcome instead of doing it twice. A fresh id is drawn once an outcome has been shown.
  const op = useRef<string | null>(null);
  // the company this form was drawn for, sent with it: the act refuses if the device acts as another one by then (27 P-1, P-2)
  const as = useFormCompany();
  // drawn by the server, the form has no handler until the page settles, so a press then was lost: the button waits, greyed (QA F11)
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [state, formAction, pending] = useActionState((prev: Outcome | null, data: FormData) => { sent.current = data; op.current ??= newOp(); data.set(OP_FIELD, op.current); return action(prev, data); }, null);
  useEffect(() => { if (state) op.current = null; }, [state]);
  const [spent, setSpent] = useState<Outcome | null>(null);
  useEffect(() => { if (!fleeting || !state?.ok) return; const t = setTimeout(() => setSpent(state), FLEETING_MS); return () => clearTimeout(t); }, [state, fleeting]);
  // the confirm step: armed against the outcome showing at the first press, so the next outcome disarms it with no effect
  const [armedAt, setArmedAt] = useState<Outcome | null | undefined>(undefined);
  const armed = armedAt !== undefined && armedAt === state;
  useEffect(() => {
    const f = formRef.current, data = sent.current;
    if (!state || (state.ok && !keep) || !f || !data) return;
    const seen = new Map<string, number>(); // fields sharing a name (criteria) come back by position, not all as the first
    for (const el of Array.from(f.elements) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[]) {
      if (!el.name || el.type === "password" || "secret" in el.dataset || el.type === "hidden" || el.type === "file" || el.type === "submit") continue;
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) { put(el, "checked", data.getAll(el.name).includes(el.value)); continue; }
      const i = seen.get(el.name) ?? 0; seen.set(el.name, i + 1);
      const v = data.getAll(el.name)[i]; if (typeof v === "string") put(el, "value", v);
    }
  }, [state, keep]);
  const closed = !!gate && !gate.ok; // closed with an empty reason: drawn nowhere, said elsewhere on the page
  // a refusal about one field marks that field invalid, ties it to the sentence and puts focus on it; any other refusal puts focus
  // on the sentence unless the member is typing in a field. The button never loses focus to <body> while the act runs: it is aria-disabled, not disabled (25 X-1, X-4).
  const saysId = useId();
  const says = useRef<HTMLParagraphElement>(null);
  const marked = useRef<Element[]>([]);
  useEffect(() => {
    for (const el of marked.current) { el.removeAttribute("aria-invalid"); unlink(el, saysId); }
    marked.current = [];
    const f = formRef.current;
    if (!state || state.ok || !f) return;
    const el = state.field ? fieldEl(f, state.field) : null;
    if (el) { el.setAttribute("aria-invalid", "true"); link(el, saysId); marked.current = [el]; el.focus(); }
    else if (!typingIn(f, document.activeElement)) says.current?.focus(); // Enter in a field (a wrong password) leaves the hand where it was
  }, [state, saysId]);
  const router = useRouter();
  const latest = useRef<Outcome | null>(null);
  useEffect(() => { latest.current = state; }, [state]);
  // the refreshed page may drop this form with its row; the sentence then goes to the top of the page (LastSaid)
  useEffect(() => () => {
    const s = latest.current;
    const stays = !follow || !s?.href || s.href.split(/[?#]/)[0] === window.location.pathname; // an href to this same page is a refresh, not a departure
    if (s?.ok && stays && sayOnLeave) window.dispatchEvent(new CustomEvent(SAID_EVENT, { detail: s.says }));
  }, [follow, sayOnLeave]);
  useEffect(() => {
    if (!state?.ok) return;
    celebrate(state);
    if (follow && state.href && state.href.split(/[?#]/)[0] !== window.location.pathname) sayLeft(state); // leaving the page takes the inline sentence with it
  }, [state, follow]);
  useEffect(() => {
    if (!state) return;
    onDone?.(state);
    if (state.ok) {
      // another site (a card payment page): the browser goes there itself; the router would first ask it for a page of ours and fail
      if (follow && state.href && leavesSite(state.href)) { window.location.assign(state.href); return; }
      // push, then refresh: a soft navigation keeps the root layout (rail, banner, badge) from before the act
      if (follow && state.href) router.push(state.href);
      router.refresh();
    } else if (state.href) router.refresh(); // a refusal that was kept (an assistant thread) shows on the page at once; the sentence links to it
  }, [state, router, follow, onDone]);
  if (closed) return gate.why ? <WhyNot why={gate.why} className={className} /> : null;
  return (
    <form ref={formRef} action={formAction} className={className} onSubmit={(e) => { if (pending) { e.preventDefault(); return; } if (confirm && !armed) { e.preventDefault(); setArmedAt(state); } }}>
      <input type="hidden" name={AS_FIELD} value={as} />
      {children}
      <div className={`flex items-center gap-3 flex-wrap ${silent ? "" : "mt-4"}`}>
        {confirm && armed && <p role="alert" className="basis-full text-[13px] font-semibold text-disputed-deep max-w-[52ch]">{confirm}</p>}
        <Button type="submit" tone={tone} disabled={!ready || undefined} aria-label={label && !(confirm && armed) ? submit : undefined} aria-disabled={pending || undefined} aria-busy={pending || undefined} onClick={(e) => { if (pending) e.preventDefault(); }}>{confirm && armed ? confirmLabel(submit) : label ?? submit}</Button>
        {confirm && armed && <Button type="button" tone="quiet" onClick={() => setArmedAt(undefined)}>Keep it</Button>}
        {after}
        {/* silent (an icon toggle): a success stays in the a11y tree for the live region but is hidden to sight; a refusal is shown,
            since the toggle did not change and nothing else would say why (review of #36) */}
        <span className={silent && !(state && !state.ok && spent !== state) ? "sr-only" : "contents"}>
          {busy && pending && <Busy what={busy} />}
          <Says outcome={(busy && pending) || spent === state ? null : state} id={saysId} ref={says} />
        </span>
      </div>
    </form>
  );
}

/** The second press of a confirm step: "Remove" → "Yes, remove". */
export const confirmLabel = (submit: string) => `Yes, ${submit.charAt(0).toLowerCase()}${submit.slice(1)}`;

/** The control a refusal names: "price", or "criteria.1" for the second of the fields sharing that name. */
export function fieldEl(f: { elements: ArrayLike<Element> }, field: string): HTMLElement | null {
  const [name, at] = field.split(".");
  const all = Array.from(f.elements).filter((el) => (el as HTMLInputElement).name === name && (el as HTMLInputElement).type !== "hidden");
  return (all[at && /^\d+$/.test(at) ? Number(at) : 0] ?? all[0] ?? null) as HTMLElement | null;
}
/** Focus is in one of the form's own fields, not on a button or lost to <body>. */
export function typingIn(f: { contains: (n: Node | null) => boolean }, at: Element | null): boolean {
  return !!at && f.contains(at) && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName) && !["submit", "button", "checkbox", "radio"].includes((at as HTMLInputElement).type);
}
/** Adds or removes one id in an element's aria-describedby, leaving a hint's id there. */
export function link(el: Element, id: string) { const ids = (el.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean); if (!ids.includes(id)) el.setAttribute("aria-describedby", [...ids, id].join(" ")); }
export function unlink(el: Element, id: string) { const ids = (el.getAttribute("aria-describedby") ?? "").split(" ").filter((x) => x && x !== id); if (ids.length) el.setAttribute("aria-describedby", ids.join(" ")); else el.removeAttribute("aria-describedby"); }

/** Sets a field the way typing does, so a controlled field's state (a live preview) follows the restored value too. */
function put(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, prop: "value" | "checked", v: string | boolean) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), prop)?.set;
  if (setter) setter.call(el, v); else (el as unknown as Record<string, unknown>)[prop] = v;
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement || prop === "checked" ? "change" : "input", { bubbles: true }));
  if (!(el instanceof HTMLSelectElement) && prop === "value") el.dispatchEvent(new Event("change", { bubbles: true }));
}

/** A slow act at work: what it is doing and the seconds so far, so a long wait never looks like nothing is happening. */
function Busy({ what }: { what: string }) {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  return (
    <p role="status" className="text-[13px] max-w-[52ch] text-ink-3 inline-flex items-center gap-2">
      <span aria-hidden className="inline-block size-3 rounded-full border-2 border-line border-t-brand animate-spin motion-reduce:animate-none" />
      <span>{what}{n >= 3 ? ` · ${n} s` : "…"}</span>
    </p>
  );
}

export function Says({ outcome, id, ref }: { outcome: Outcome | null; id?: string; ref?: React.Ref<HTMLParagraphElement> }) {
  return (
    // capped: in an auto-sized grid column a long sentence would otherwise widen the column and squeeze its row to nothing.
    // tabIndex -1: a refusal not about one field puts focus here, so a screen reader keeps its place (25 X-1)
    <p id={id} ref={ref} tabIndex={-1} aria-live="polite" className={`text-[13px] max-w-[52ch] ${outcome ? (outcome.ok ? "text-verified-deep" : "text-disputed-deep") : "text-ink-3"}`}>
      {outcome ? outcome.says : ""}
      {outcome && !outcome.ok && outcome.href && <> <a className="underline" href={outcome.href}>Go there</a></>}
      {outcome && !outcome.ok && /^PT-[A-Z2-9]{6}$/.test(outcome.code) && <> <a className="underline" href={`/help?fault=${outcome.code}`}>Tell support, quoting {outcome.code}</a></>}
    </p>
  );
}
