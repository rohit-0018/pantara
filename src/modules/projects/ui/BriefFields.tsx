"use client";
// The project form's fuller brief (client call 2026-11-07): the objective with a voice button, whether the business exists and its context,
// reference links, and collaborators from the company's own members. The same fields make a project and edit it.
import { useState } from "react";
import { Field, Input, Textarea } from "@/ui/prim";
import { useDictation } from "@/modules/agent/ui/useDictation";
import { DictateButton } from "@/modules/agent/ui/DictateButton";

export type BriefValue = { title?: string; objective?: string; existingBusiness?: boolean; context?: string; references?: string[]; collaboratorIds?: string[] };

function Voiced({ name, label, hint, value, rows, maxLength, serverDictation }: { name: string; label: string; hint?: string; value: string; rows: number; maxLength: number; serverDictation: boolean }) {
  const [text, setText] = useState(value);
  const dict = useDictation(setText, serverDictation);
  return (
    <Field label={label} hint={hint} trail={dict.supported ? <DictateButton listening={dict.listening} busy={dict.transcribing} error={dict.error} disabled={false} onToggle={() => dict.toggle(text)} /> : undefined}>
      <Textarea name={name} rows={rows} maxLength={maxLength} value={text} onChange={(e) => { dict.cut(); setText(e.target.value); }} className="!min-h-0 pr-12" />
    </Field>
  );
}

const linksOk = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean).every((l) => { try { return /^https?:$/.test(new URL(l).protocol); } catch { return false; } });

export function BriefFields({ value = {}, members, serverDictation, withTitle = true }: { value?: BriefValue; members: { personId: string; name: string }[]; serverDictation: boolean; withTitle?: boolean }) {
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
      {existing && <Voiced name="context" label="What the business is today" hint="What it does, who it serves, how big it is: the Studio plans from it." value={value.context ?? ""} rows={3} maxLength={2000} serverDictation={serverDictation} />}
      <Field label="References (optional)" hint="One link a line, http or https: a site, a deck, a brief." error={bad ? "Each line must be a link that starts with http:// or https://." : undefined}>
        <Textarea name="references" rows={2} maxLength={2600} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://" className="!min-h-0" />
      </Field>
      {members.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1">Collaborators (optional)</legend>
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
