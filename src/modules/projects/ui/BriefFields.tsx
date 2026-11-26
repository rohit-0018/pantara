"use client";
// The project form's fuller brief (client call 2026-11-07): the objective with a voice button, whether the business exists and its context,
// reference links, and collaborators from the company's own members. The same fields make a project and edit it.
import { useState } from "react";
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { TYPE, REVENUE, GOAL, TEAM, TOOLS, TOOLS_FOR, type BusinessProfile } from "../profile";
import { useDictation } from "@/modules/agent/ui/useDictation";
import { DictateButton } from "@/modules/agent/ui/DictateButton";

export type BriefValue = { title?: string; objective?: string; existingBusiness?: boolean; context?: string; profile?: BusinessProfile | null; references?: string[]; collaboratorIds?: string[] };

function Voiced({ name, label, hint, value, rows, maxLength, serverDictation }: { name: string; label: string; hint?: string; value: string; rows: number; maxLength: number; serverDictation: boolean }) {
  const [text, setText] = useState(value);
  const dict = useDictation(setText, serverDictation);
  return (
    <Field label={label} hint={hint} trail={dict.supported ? <DictateButton listening={dict.listening} busy={dict.transcribing} error={dict.error} disabled={false} onToggle={() => dict.toggle(text)} /> : undefined}>
      <Textarea name={name} rows={rows} maxLength={maxLength} value={text} onChange={(e) => { dict.cut(); setText(e.target.value); }} className="!min-h-0 pr-12" />
    </Field>
  );
}

const chip = "flex items-center rounded-full bg-sunk px-3 h-8 text-[13px] cursor-pointer has-[:checked]:bg-brand-soft has-[:checked]:ring-2 has-[:checked]:ring-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink";

const ask = "font-display font-[800] text-[20px] leading-[1.15] tracking-[-0.02em] text-ink";

function Pick<K extends string>({ legend, name, opts, label, value, onPick, required }: { legend: string; name: string; opts: readonly K[]; label: (k: K) => string; value?: K; onPick?: (k: K) => void; required?: boolean }) {
  return (
    <fieldset className="grid gap-2">
      <legend className={`${ask} mb-3`}>{legend}</legend>
      <div className="flex flex-wrap gap-1.5">{opts.map((k, i) => (
        <label key={k} className={chip}><input type="radio" name={name} value={k} defaultChecked={value === k} required={required && i === 0} onChange={() => onPick?.(k)} className="sr-only" /><span>{label(k)}</span></label>
      ))}</div>
    </fieldset>
  );
}


/** The existing-business step as a short Q&A, one question at a time (client call 2026-11-24, 01:25:09): the same fields as before, every
 *  one kept in the form, so the same answers reach the same act; four are required, the rest can be skipped. */
function BusinessStep({ value, emailDomain, need = true, last }: { value?: BusinessProfile | null; emailDomain?: string; need?: boolean; /** the closing question */ last: React.ReactNode }) {
  const [type, setType] = useState<BusinessProfile["type"] | undefined>(value?.type);
  const [tools, setTools] = useState<string[]>(value?.tools ?? []);
  const [said, setSaid] = useState<Record<string, boolean>>({ revenue: !!value?.revenue, goal: !!value?.goal });
  const [site, setSite] = useState(value?.website ?? (emailDomain ? `https://${emailDomain}` : ""));
  const [at, setAt] = useState(0);
  const offered = type ? TOOLS_FOR[type] : [];
  const next = (i: number) => window.setTimeout(() => setAt((a) => (a === i ? i + 1 : a)), 220); // a pick moves on, a beat after the chip lights
  const steps: { done: boolean; body: React.ReactNode }[] = [
    { done: !!type, body: <Pick legend="What kind of business is it?" name="bp_type" opts={TYPE.keys} label={TYPE.label} value={value?.type} onPick={(k) => { setType(k); setTools((t) => t.filter((x) => (TOOLS_FOR[k] as string[]).includes(x))); next(0); }} required={need} /> },
    { done: said.revenue!, body: <Pick legend="Roughly what does it make a month?" name="bp_revenue" opts={REVENUE.keys} label={REVENUE.label} value={value?.revenue} onPick={() => { setSaid((x) => ({ ...x, revenue: true })); next(1); }} required={need} /> },
    { done: !need || site.trim() !== "", body: <div className="grid gap-3"><p className={ask}>Where does it live online?</p><Field label="Website" hint="Its address, so the Studio can read what it says."><Input name="bp_website" inputMode="url" autoComplete="url" required={need} maxLength={300} value={site} onChange={(e) => setSite(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (site.trim()) setAt(3); } }} placeholder="https://" /></Field></div> },
    { done: said.goal!, body: <Pick legend="What should this project do for it?" name="bp_goal" opts={GOAL.keys} label={GOAL.label} value={value?.goal} onPick={() => { setSaid((x) => ({ ...x, goal: true })); next(3); }} required={need} /> },
    { done: true, body: (
      <div className="grid gap-4">
        <p className={ask}>Who works on it today?</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Team today"><Select name="bp_team" defaultValue={value?.team ?? ""}><option value="">Not said</option>{TEAM.keys.map((k) => <option key={k} value={k}>{TEAM.label(k)}</option>)}</Select></Field>
          <Field label="Roles already covered"><Input name="bp_roles" maxLength={200} defaultValue={value?.roles ?? ""} placeholder="Founder, one designer, a bookkeeper" /></Field>
        </div>
      </div>) },
    { done: true, body: <div className="grid gap-3"><p className={ask}>Who does it reach, and where?</p><Field label="Audience size and main channels"><Input name="bp_audience" maxLength={200} defaultValue={value?.audience ?? ""} placeholder="12k newsletter, Instagram, word of mouth" /></Field></div> },
    { done: true, body: type ? (
      <fieldset className="grid gap-2">
        <legend className={`${ask} mb-3`}>What does it run on today?</legend>
        <div className="flex flex-wrap gap-1.5">{offered.map((k) => (
          <label key={k} className={chip}><input type="checkbox" name="bp_tools" value={k} checked={tools.includes(k)} onChange={(e) => setTools((t) => (e.target.checked ? [...t, k] : t.filter((x) => x !== k)))} className="sr-only" /><span>{TOOLS.label(k)}</span></label>
        ))}</div>
        <Input name="bp_toolsOther" maxLength={120} defaultValue={value?.toolsOther ?? ""} placeholder="Others, if any" aria-label="Other tools" />
      </fieldset>
    ) : <p className="text-[13px] text-ink-2">Pick a kind of business first to see the tools people usually run it on.</p> },
    { done: true, body: last },
  ];
  const optional = at >= 4;
  return (
    // a required answer left blank on another question brings that question back (the browser cannot point at a hidden field)
    <div className="grid gap-4 rounded-[20px] border border-line bg-surface p-5" onInvalidCapture={(e) => { const q = (e.target as HTMLElement).closest<HTMLElement>("[data-q]")?.dataset.q; if (q) setAt(Number(q)); }}>
      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3 tabular-nums">{at + 1} of {steps.length}</span>
        <span aria-hidden className="relative flex-1 h-1 rounded-full bg-sunk overflow-hidden"><span className="absolute inset-0 origin-left bg-brand transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" style={{ transform: `scaleX(${(at + 1) / steps.length})` }} /></span>
      </div>
      {steps.map((q, i) => <div key={i} data-q={i} hidden={i !== at} className={i === at ? "arrive min-h-[120px]" : undefined}>{q.body}</div>)}
      <div className="flex items-center gap-2">
        {at > 0 && <button type="button" onClick={() => setAt(at - 1)} className="h-9 px-4 rounded-full text-[13px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk cursor-pointer">Back</button>}
        {at < steps.length - 1 && <button type="button" onClick={() => setAt(at + 1)} disabled={!steps[at]!.done} className="ml-auto h-9 px-5 rounded-full bg-ink text-paper text-[13px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">{optional ? "Next, or skip" : "Next"}</button>}
      </div>
    </div>
  );
}

const linksOk = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean).every((l) => { try { return /^https?:$/.test(new URL(l).protocol); } catch { return false; } });

export function BriefFields({ value = {}, members, serverDictation, withTitle = true, emailDomain }: { value?: BriefValue; members: { personId: string; name: string }[]; serverDictation: boolean; withTitle?: boolean; /** a work email's domain, to prefill the website */ emailDomain?: string }) {
  const [existing, setExisting] = useState(!!value.existingBusiness);
  const [links, setLinks] = useState((value.references ?? []).join("\n"));
  const bad = links.trim() !== "" && !linksOk(links);
  return (
    <div className="grid gap-4">
      {withTitle && <Field label="Title"><Input name="title" required maxLength={160} defaultValue={value.title} /></Field>}
      {withTitle && <Voiced name="objective" label="Objective (optional)" value={value.objective ?? ""} rows={2} maxLength={4000} serverDictation={serverDictation} />}
      <label className="flex items-center gap-2.5 text-[13.5px] font-semibold cursor-pointer w-fit">
        <input type="checkbox" name="existingBusiness" checked={existing} onChange={(e) => setExisting(e.target.checked)} className="w-4 h-4" />Existing business?
      </label>
      {existing && <BusinessStep value={value.profile} emailDomain={emailDomain} need={!(value.existingBusiness && !value.profile)}
        last={<Voiced name="context" label="Anything else about the business (optional)" hint="What it does, who it serves: the Studio plans from it." value={value.context ?? ""} rows={3} maxLength={2000} serverDictation={serverDictation} />} />}
      <Field label="References (optional)" hint="One link a line, http or https: a site, a deck, a brief." error={bad ? "Each line must be a link that starts with http:// or https://." : undefined}>
        <Textarea name="references" rows={2} maxLength={2600} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://" className="!min-h-0" />
      </Field>
      {members.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="text-[12.5px] font-semibold text-ink-3 mb-1">Collaborators (optional)</legend>
          <div className="flex flex-wrap gap-1.5">{members.map((m) => (
            <label key={m.personId} className="flex items-center gap-2 rounded-full bg-sunk px-3 h-8 text-[13px] cursor-pointer has-[:checked]:bg-brand-soft has-[:checked]:ring-2 has-[:checked]:ring-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
              <input type="checkbox" name="collaboratorIds" value={m.personId} defaultChecked={value.collaboratorIds?.includes(m.personId)} className="sr-only" /><span>{m.name}</span>
            </label>
          ))}</div>
          <span className="text-[12.5px] text-ink-3">People of your company who work on it. Nobody is invited or emailed.</span>
        </fieldset>
      )}
    </div>
  );
}
