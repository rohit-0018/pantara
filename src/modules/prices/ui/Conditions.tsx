// What the figures are read over, on one row (pantara1 /consensus): the field as one fold, the period as chips that apply at once,
// the saved views, and size, currency and saving the view in one "More filters" fold. Saved views are chips too, each one answered when it is opened.
import Link from "next/link";
import Form from "next/form";
import { Chip } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { saveViewAction, deleteViewAction } from "@/app/_actions/prices";
import { CURRENCIES } from "@/core/money";

type SP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };
type Gate = () => { ok: true } | { ok: false; why: string };
type F = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };

const PERIODS: [string, string][] = [["30", "30 days"], ["90", "90 days"], ["365", "A year"], ["730", "Two years"]];

export function Conditions({ sp, fields, withData, views, member, gate, currency }: { sp: SP; fields: F[]; withData: Set<string>; views: { id: string; name: string }[]; member: boolean; gate: Gate; currency: string }) {
  const href = (patch: Partial<SP>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, view: undefined, ...patch })) if (v) u.set(k, String(v)); const q = u.toString(); return q ? `/prices?${q}` : "/prices"; };
  const days = sp.days ?? "365";
  const shown = fields.filter((f) => withData.has(f.id) || f.id === sp.field);
  const more = !!(sp.min || sp.max || (sp.currency && sp.currency !== "GBP"));
  return (
    <section aria-label="What the figures cover" className="flex gap-x-3 gap-y-2 flex-wrap items-center">
      <details className="group [&>summary::-webkit-details-marker]:hidden open:basis-full">
        <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-8 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold">
          {sp.field ? fields.find((f) => f.id === sp.field)?.name ?? sp.field : "All fields"}<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span>
        </summary>
        <div role="group" aria-label="Field" className="flex gap-1.5 flex-wrap mt-2">
          <Chip href={href({ field: undefined })} active={!sp.field}>All fields</Chip>
          {shown.map((f) => <Chip key={f.id} href={href({ field: f.id })} active={sp.field === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }}>{f.name}</Chip>)}
        </div>
      </details>
      <div role="group" aria-label="Period" className="flex gap-1.5 flex-wrap">
        {PERIODS.map(([v, l]) => <Chip key={v} href={href({ days: v === "365" ? undefined : v })} active={days === v}>{l}</Chip>)}
      </div>
      {views.length > 0 && (
        <div role="group" aria-label="Your saved views" className="flex gap-1.5 flex-wrap items-center">
          <span className="text-[12.5px] font-semibold text-ink-2">Saved:</span>
          {views.map((v) => <Chip key={v.id} href={`/prices?view=${v.id}`} active={sp.view === v.id} tone="quiet">{v.name}</Chip>)}
        </div>
      )}
      <details className="group [&>summary::-webkit-details-marker]:hidden open:basis-full md:ml-auto open:ml-0" open={more}>
        <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-8 rounded-full border border-line px-4 text-[13px] font-semibold hover:bg-sunk">More filters{more ? " · on" : ""}</summary>
        <div className="mt-3 rounded-[20px] bg-surface p-5 grid gap-4">
          <Form action="/prices" scroll={false} className="grid gap-2 grid-cols-2 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end">
            {sp.field && <input type="hidden" name="field" value={sp.field} />}{sp.days && <input type="hidden" name="days" value={sp.days} />}
            <Field label="Smallest price"><Input name="min" defaultValue={sp.min ?? ""} inputMode="decimal" /></Field>
            <Field label="Largest price"><Input name="max" defaultValue={sp.max ?? ""} inputMode="decimal" /></Field>
            <Field label="Currency"><Select name="currency" defaultValue={currency}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Show</button>
          </Form>
          {member && (
            <div className="grid gap-3 border-t border-line-2 pt-4">
              <ActForm gate={gate()} action={saveViewAction} submit="Save this view" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0">
                {Object.entries({ field: sp.field, days: sp.days, min: sp.min, max: sp.max, currency: sp.currency }).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
                <Field label="Name it"><Input name="name" required maxLength={80} className="py-1.5" /></Field>
              </ActForm>
              {views.length > 0 && (
                <ul className="flex gap-2 flex-wrap">{views.map((v) => (
                  <li key={v.id} className="flex items-center gap-1 rounded-full bg-sunk pl-3.5 pr-1 py-1 text-[13px]">
                    <Link href={`/prices?view=${v.id}`} scroll={false} className="font-semibold hover:underline">{v.name}</Link>
                    <ActForm gate={gate()} action={deleteViewAction} submit="Remove" tone="quiet" follow={false} className="[&>div]:mt-0 [&_button]:!py-1 [&_button]:!px-3 [&_button]:!text-[12px]"><input type="hidden" name="viewId" value={v.id} /></ActForm>
                  </li>
                ))}</ul>
              )}
            </div>
          )}
        </div>
      </details>
    </section>
  );
}
