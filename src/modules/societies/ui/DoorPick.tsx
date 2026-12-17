"use client";
// Who can join a new society, picked from tiles in the words the list uses (the owner 2026-12-08: "kinda tidy this page up"): one tile per
// door, and under them only the setting the picked door needs. The door's kind goes out as `kind`, its setting under its own key, as before.
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/ui/icons";
import { Field, Input, Select } from "@/ui/prim";
import { joinRule } from "./JoinBox";

/** A setting that needs a word of help gets it behind an "i", not under the field (the owner 2026-12-08). */
const INFO: Record<string, string> = {
  threshold: "At first you are the only member, so keep this at 1. As more companies join, raise it from your society's page under Who can join.",
};

/** The "i" beside a label: a press opens the help, a press anywhere else or Esc closes it. */
function Info({ text, about }: { text: string; about: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <span ref={box} className="relative inline-flex">
      <button type="button" aria-label={`About ${about}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className="grid place-items-center size-[18px] rounded-full bg-sunk text-[11px] font-bold italic font-serif text-ink-2 cursor-pointer transition-colors hover:bg-[color:var(--tint-brand)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">i</button>
      {open && (
        <span id={id} role="note" className="absolute -left-2 top-[calc(100%+8px)] z-20 w-[260px] max-w-[calc(100vw-56px)] rounded-[14px] bg-surface p-3 text-[12.5px] font-normal leading-[1.5] text-ink-2 shadow-[0_12px_32px_-12px_rgba(20,13,28,0.35),inset_0_0_0_1px_var(--color-line)]">{text}</span>
      )}
    </span>
  );
}

/** A door the form offers: its kind and the settings it needs (the ask list of doors.ts, as plain data). */
export type PickDoor = { kind: string; asks: { key: string; label: string; type: "number" | "field"; min?: number; max?: number; default?: number }[] };

export function DoorPick({ doors, fields, initial }: { doors: PickDoor[]; fields: { id: string; name: string; /** its bracket: the options group by it */ group?: string }[]; /** the door picked first; the first one when not given */ initial?: string }) {
  const [kind, setKind] = useState(initial ?? doors[0]?.kind ?? "open");
  const asks = doors.find((d) => d.kind === kind)?.asks ?? [];
  return (
    <fieldset className="grid gap-3 min-w-0">
      <legend className="text-[13px] font-semibold text-ink mb-2">Who can join</legend>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
        {doors.map((d) => {
          const rule = joinRule(d.kind, {});
          const label = d.kind === "score_min" ? "Trust Score bar" : rule.label;
          return (
            <label key={d.kind} className="flex items-center gap-2.5 min-w-0 rounded-[14px] bg-surface px-3 py-2.5 text-[13.5px] font-semibold text-ink-2 cursor-pointer transition-colors shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-sunk has-[:checked]:text-ink has-[:checked]:bg-[color:var(--tint-brand)] has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--color-brand)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
              <input type="radio" name="kind" value={d.kind} checked={kind === d.kind} onChange={() => setKind(d.kind)} className="sr-only" />
              <span aria-hidden className="grid place-items-center size-7 shrink-0 rounded-[9px] bg-sunk text-ink"><Icon name={rule.icon} size={15} /></span>
              <span className="min-w-0">{label}</span>
            </label>
          );
        })}
      </div>
      {asks.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4 pt-1">
          {asks.map((a) => a.type === "field"
            ? <Field key={a.key} label={a.label}><Select name={a.key} defaultValue={a.default === undefined ? "" : String(a.default)} required><option value="">Choose a field</option>{fieldOptions(fields)}</Select></Field>
            : INFO[a.key]
              ? <div key={a.key}>
                  <span className="flex items-center gap-1.5 mb-1.5"><label htmlFor={`door-${a.key}`} className="text-[13px] font-semibold text-ink-2">{a.label}</label><Info text={INFO[a.key]!} about={a.label.toLowerCase()} /></span>
                  <Input id={`door-${a.key}`} name={a.key} type="number" min={a.min} max={a.max} defaultValue={a.default === undefined ? undefined : String(a.default)} required />
                </div>
              : <Field key={a.key} label={a.label}><Input name={a.key} type="number" min={a.min} max={a.max} defaultValue={a.default === undefined ? undefined : String(a.default)} required /></Field>)}
        </div>
      )}
    </fieldset>
  );
}

/** The fields as options, under their bracket when they have one. */
function fieldOptions(fields: { id: string; name: string; group?: string }[]) {
  if (!fields.some((f) => f.group)) return fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>);
  const groups = [...new Set(fields.map((f) => f.group ?? "Other work"))];
  return groups.map((g) => <optgroup key={g} label={g}>{fields.filter((f) => (f.group ?? "Other work") === g).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>);
}
