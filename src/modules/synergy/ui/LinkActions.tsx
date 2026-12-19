"use client";
// What can be done with a link, as one row of buttons (2026-12-19): the main one filled, the others open in place under the row, one at a
// time, so a card never shows three forms at once. Useful and Not useful are the two thumbs at its end.
import { useId, useState } from "react";
import { Button, ButtonLink, Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { Icon } from "@/ui/icons";
import { inviteAction } from "@/app/_actions/jobs";
import { askIntroductionAction } from "@/app/_actions/network";
import { markLinkAction, revealLinkAction, introduceAction, addToPlanAction } from "@/app/_actions/synergy";
import type { LinkView, ActionTargets } from "../queries";
import { CHIP } from "./marks";

type Gate = { ok: true } | { ok: false; why: string };
type Tool = { id: string; label: string; body: React.ReactNode };

const THUMB = "M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11zM7 11l4-8a2.6 2.6 0 0 1 2.6 2.6V9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7";
const Thumb = ({ down, on }: { down?: boolean; on?: boolean }) => <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={down ? "rotate-180" : ""}><path d={THUMB} /></svg>;
const THUMB_FORM = "[&_button]:!size-11 [&_button]:!min-h-0 [&_button]:!p-0";

/** One choice in a list: a whole row to press, ringed when picked. */
function Pick({ name, value, label, note, first }: { name: string; value: string; label: string; note?: string; first: boolean }) {
  return (
    <label className="flex items-center gap-3 min-h-11 px-3.5 py-2 rounded-[14px] bg-surface text-[13.5px] cursor-pointer shadow-[inset_0_0_0_1px_var(--color-line)] has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--color-brand)] hover:bg-[color:var(--tint-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink transition-[background-color,box-shadow]">
      <input type="radio" name={name} value={value} defaultChecked={first} className="accent-brand size-4 shrink-0" />
      <span className="min-w-0 flex-1 flex items-baseline justify-between gap-x-3 flex-wrap"><span className="font-semibold text-ink [overflow-wrap:anywhere]">{label}</span>{note && <span className="text-[12px] text-ink-3">{note}</span>}</span>
    </label>
  );
}

export function LinkActions({ l, targets, gate, outside }: { l: LinkView; targets?: ActionTargets; gate: Gate; outside?: { label: string; href: string }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const base = useId();
  const id = <input type="hidden" name="linkId" value={l.id} />;
  const company = <input type="hidden" name="companyId" value={l.other.id} />;
  const canWork = l.way === "they_help" || l.way === "both";
  const list = "grid auto-rows-max gap-1.5 max-h-[248px] overflow-y-auto overscroll-contain p-px";
  const tools: Tool[] = [];
  if (gate.ok) {
    if (l.way === "intro") tools.push({ id: "intro", label: "Introduce them", body: <ActForm gate={gate} action={introduceAction} submit="Send the introduction" tone="brand" className="grid">{id}<Field label="Your note (optional)"><Textarea name="note" rows={2} maxLength={500} /></Field></ActForm> });
    if (l.way === "via" && l.third) tools.push({ id: "via", label: `Ask ${l.third.name} to introduce you`, body: (
      <ActForm gate={gate} action={askIntroductionAction} submit={`Ask ${l.third.name}`} tone="brand" className="grid">
        <input type="hidden" name="viaCompanyId" value={l.third.id} /><input type="hidden" name="toCompanyId" value={l.other.id} />
        <Field label="Your message"><Textarea name="body" rows={3} required minLength={3} maxLength={1000} defaultValue={`Would you introduce me to ${l.other.name}? ${l.says}.`} /></Field>
      </ActForm>) });
    if (canWork && targets && targets.jobs.length > 0) tools.push({ id: "job", label: "Invite to a job", body: (
      <ActForm gate={gate} action={inviteAction} submit="Send the invitation" tone="brand" className="grid">{company}
        <fieldset className={list}><legend className="sr-only">Which job</legend>{targets.jobs.map((j, i) => <Pick key={j.id} name="jobId" value={j.id} label={j.title} note={j.code} first={i === 0} />)}</fieldset>
      </ActForm>) });
    if (canWork && targets && targets.rows.length > 0) tools.push({ id: "plan", label: "Add to a plan", body: (
      <ActForm gate={gate} action={addToPlanAction} submit="Add them" tone="brand" className="grid">{company}
        <fieldset className={list}><legend className="sr-only">Which piece of a plan</legend>{targets.rows.map((r, i) => <Pick key={`${r.planId}:${r.seq}`} name="row" value={`${r.planId}:${r.seq}`} label={r.title} first={i === 0} />)}</fieldset>
      </ActForm>) });
  }
  if (outside?.length && (l.kind === "supply" || l.kind === "skills")) tools.push({ id: "outside", label: "Outside Pantara", body: (
    <div className="flex gap-2 flex-wrap">{outside.map((o) => <a key={o.href} href={o.href} rel="noopener noreferrer" target="_blank" className={`${CHIP} !h-9 px-3.5 bg-surface text-ink shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-[color:var(--tint-brand)] transition-colors`}>{o.label}<Icon name="open" size={13} /></a>)}</div>) });
  const message = l.way !== "intro" && l.way !== "via";
  // one filled button a card: show a private link, else make or ask for the introduction, else write to them
  const lead = gate.ok && l.privateMine ? "show" : message ? "message" : tools[0]?.id;
  return (
    <div className="grid pt-4 border-t border-line">
      <div className="flex items-center gap-2 flex-wrap">
        {gate.ok && l.privateMine && <ActForm gate={gate} action={revealLinkAction} submit="Show them" tone="brand" confirm={`${l.other.name} will see what you are looking for.`} silent className="[&_button]:text-[13px] [&_button]:px-3.5 [&_button]:py-1.5">{id}</ActForm>}
        {message && <ButtonLink href={`/inbox?with=${l.other.handle}`} size="sm" tone={lead === "message" ? "brand" : "line"}>Message</ButtonLink>}
        {tools.map((t) => (
          <Button key={t.id} type="button" size="sm" tone={lead === t.id ? "brand" : "line"} aria-expanded={open === t.id} aria-controls={`${base}-${t.id}`} onClick={() => setOpen(open === t.id ? null : t.id)} className={lead !== t.id && open === t.id ? "bg-[color:var(--tint-brand)]" : ""}>
            {t.label}<Icon name="chevron" size={13} className={`motion-safe:transition-transform ${open === t.id ? "-rotate-90" : "rotate-90"}`} />
          </Button>
        ))}
        {gate.ok && (
          <span className="ml-auto flex items-center gap-1.5">
            <ActForm gate={gate} action={markLinkAction} submit={l.mark === "useful" ? "Marked useful" : "Useful"} label={<span className={l.mark === "useful" ? "text-brand-ink" : "text-ink-2"}><Thumb on={l.mark === "useful"} /></span>} tone="quiet" silent follow={false} className={THUMB_FORM}>{id}<input type="hidden" name="verdict" value="useful" /></ActForm>
            <ActForm gate={gate} action={markLinkAction} submit="Not useful" label={<span className="text-ink-2"><Thumb down /></span>} tone="quiet" silent follow={false} className={THUMB_FORM}>{id}<input type="hidden" name="verdict" value="not_useful" /></ActForm>
          </span>
        )}
      </div>
      {!gate.ok && gate.why && <WhyNot why={gate.why} className="mt-3" />}
      {tools.map((t) => (
        <div key={t.id} id={`${base}-${t.id}`} className="syn-fold" data-open={open === t.id} inert={open !== t.id}><div><div className="mt-3 rounded-[18px] bg-sunk p-3.5">{t.body}</div></div></div>
      ))}
    </div>
  );
}
