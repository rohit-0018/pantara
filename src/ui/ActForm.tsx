"use client";
// A form that runs a server action wrapping an act, prints exactly what the act said, and follows its href.
import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { Button } from "./prim";
import { WhyNot } from "./WhyNot";
import { SAID_EVENT } from "./LastSaid";

export type FormAction = (prev: Outcome | null, data: FormData) => Promise<Outcome>;

export function ActForm({ action, children, submit, tone = "brand", className, follow = true, onDone, after, gate }: {
  action: FormAction; children: React.ReactNode; submit: string; tone?: "brand" | "dark" | "quiet" | "line"; className?: string; follow?: boolean; onDone?: (o: Outcome) => void;
  /** Rendered after the primary button, so Enter in a field still submits the primary one. */ after?: React.ReactNode;
  /** From `allowed()`: when not ok the form is not drawn and the reason stands where it would be. */ gate?: { ok: true } | { ok: false; why: string };
}) {
  // React clears a form after every submit, refused or not; a refusal must not wipe what was typed (design/21: a failed sign-in
  // emptied the email, a refused post emptied the whole job), so the last submit's values are put back, never a password
  const sent = useRef<FormData | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState((prev: Outcome | null, data: FormData) => { sent.current = data; return action(prev, data); }, null);
  useEffect(() => {
    const f = formRef.current, data = sent.current;
    if (!state || state.ok || !f || !data) return;
    for (const el of Array.from(f.elements) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[]) {
      if (!el.name || el.type === "password" || el.type === "hidden" || el.type === "file" || el.type === "submit") continue;
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) { el.checked = data.getAll(el.name).includes(el.value); continue; }
      const v = data.get(el.name); if (typeof v === "string") el.value = v;
    }
  }, [state]);
  const closed = !!gate && !gate.ok; // closed with an empty reason: drawn nowhere, said elsewhere on the page
  const router = useRouter();
  const latest = useRef<Outcome | null>(null);
  useEffect(() => { latest.current = state; }, [state]);
  // the refreshed page may drop this form with its row; the sentence then goes to the top of the page (LastSaid)
  useEffect(() => () => {
    const s = latest.current;
    const stays = !follow || !s?.href || s.href.split(/[?#]/)[0] === window.location.pathname; // an href to this same page is a refresh, not a departure
    if (s?.ok && stays) window.dispatchEvent(new CustomEvent(SAID_EVENT, { detail: s.says }));
  }, [follow]);
  useEffect(() => {
    if (!state) return;
    onDone?.(state);
    if (state.ok) {
      // push, then refresh: a soft navigation keeps the root layout (rail, banner, badge) from before the act
      if (follow && state.href) router.push(state.href);
      router.refresh();
    }
  }, [state, router, follow, onDone]);
  if (closed) return gate.why ? <WhyNot why={gate.why} className={className} /> : null;
  return (
    <form ref={formRef} action={formAction} className={className}>
      {children}
      <div className="mt-4 flex items-center gap-3 flex-wrap">
        <Button type="submit" tone={tone} disabled={pending}>{pending ? "…" : submit}</Button>
        {after}
        <Says outcome={state} />
      </div>
    </form>
  );
}

export function Says({ outcome }: { outcome: Outcome | null }) {
  return (
    // capped: in an auto-sized grid column a long sentence would otherwise widen the column and squeeze its row to nothing
    <p aria-live="polite" className={`text-[13px] max-w-[52ch] ${outcome ? (outcome.ok ? "text-verified-deep" : "text-disputed-deep") : "text-ink-3"}`}>
      {outcome ? outcome.says : ""}
      {outcome && !outcome.ok && outcome.href && <> <a className="underline" href={outcome.href}>Go there</a></>}
      {outcome && !outcome.ok && /^PT-[A-Z2-9]{6}$/.test(outcome.code) && <> <a className="underline" href={`/help?fault=${outcome.code}`}>Tell support, quoting {outcome.code}</a></>}
    </p>
  );
}
