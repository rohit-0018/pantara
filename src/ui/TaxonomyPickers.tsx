"use client";
// The two lists as pickers (client checklist, items 73-77), one look wherever they are asked: sign-up, Settings, the Directory and the
// Market. Industries: one main sub-bracket, up to two more, and "Something else" in a few words. Fields of work: ticks by bracket, up to a
// limit (five for a worker), the rest greyed once it is reached. The lists come in as data; nothing here names an industry or a field.
import { useState } from "react";
import { Select } from "./Select";

type IndustryBracket = { id: string; name: string; subs: { id: string; name: string }[] };
type FieldBracket = { id: string; name: string; fields: { id: string; name: string; licence?: string | null }[] };

const lbl = "text-[13px] font-semibold text-ink-2";

/** Options grouped by bracket; `brackets` adds a whole bracket as a choice above its sub-brackets (for filters and investors). */
export function IndustryOptions({ tree, brackets = false }: { tree: IndustryBracket[]; brackets?: boolean }) {
  return <>{tree.map((b) => (
    <optgroup key={b.id} label={b.name}>
      {brackets && <option value={b.id}>{b.name}: all</option>}
      {b.subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </optgroup>
  ))}</>;
}

export function IndustryPicker({ tree, main, more = [], other, filedAs, max = 2 }: { tree: IndustryBracket[]; main?: string | null; more?: string[]; other?: string | null; /** where Pantara AI filed the company's own words */ filedAs?: string | null; max?: number }) {
  return (
    <div className="grid gap-3">
      <label className="grid gap-1.5"><span className={lbl}>Main industry</span>
        <Select name="industry_main" defaultValue={main ?? ""}><option value="">Pick one</option><IndustryOptions tree={tree} /></Select>
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        {Array.from({ length: max }, (_, i) => (
          <label key={i} className="grid gap-1.5"><span className={lbl}>{i === 0 ? "Also in (optional)" : "And (optional)"}</span>
            <Select name="industry_more" defaultValue={more[i] ?? ""}><option value="">None</option><IndustryOptions tree={tree} /></Select>
          </label>
        ))}
      </div>
      <label className="grid gap-1.5"><span className={lbl}>Something else? Say it in a few words</span>
        <input name="industry_other" maxLength={80} defaultValue={other ?? ""} placeholder="For example: mobile dog grooming" className="h-11 rounded-[14px] border border-line bg-surface px-3.5 text-[14px]" />
        <span className="text-[12px] text-ink-3">{filedAs ? `Pantara AI filed it under ${filedAs}.` : "Pantara AI files it under the nearest industry. When enough businesses write the same thing, it becomes one of its own."}</span>
      </label>
    </div>
  );
}

export function FieldPicker({ tree, name, picked = [], max, legend }: { tree: FieldBracket[]; name: string; picked?: string[]; max?: number; legend: string }) {
  const [on, setOn] = useState<Set<string>>(new Set(picked));
  const full = max !== undefined && on.size >= max;
  return (
    <fieldset className="grid gap-3">
      <legend className="text-[13px] font-semibold text-ink-2 mb-1">{legend}{max !== undefined && <span className="font-normal text-ink-3"> · up to {max}, {on.size} picked</span>}</legend>
      {tree.map((b) => (
        <div key={b.id || "loose"} className="grid gap-1.5">
          <span className="text-[12px] font-semibold text-ink-3">{b.name}</span>
          <div className="flex flex-wrap gap-2">
            {b.fields.map((f) => {
              const ticked = on.has(f.id); const off = full && !ticked;
              return (
                <label key={f.id} className={`tap-44 inline-flex items-center rounded-full border border-line px-3 py-1 text-[13px] font-semibold has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${off ? "opacity-45 cursor-not-allowed" : "cursor-pointer"}`} title={f.licence ? "Taking these jobs needs a checked licence" : undefined}>
                  <input type="checkbox" name={name} value={f.id} checked={ticked} disabled={off} className="sr-only"
                    onChange={(e) => setOn((s) => { const n = new Set(s); if (e.target.checked) n.add(f.id); else n.delete(f.id); return n; })} />
                  {f.name}{f.licence ? " · licence" : ""}
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
