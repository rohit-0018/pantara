// What the figures are read over, as one toolbar (2026-12-08, the Societies toolbar's look): the period as a segmented control whose
// picked fill slides from one to the next, the field as a fold of chips, the saved views as chips, and size, currency and saving the view
// in one "More filters" fold. Every choice is a link that applies at once; a saved view is answered when it is opened.
import Link from "next/link";
import Form from "next/form";
import { Chip } from "@/ui/proto";
import { Button, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";
import { saveViewAction, deleteViewAction } from "@/app/_actions/prices";
import { CURRENCIES } from "@/core/money";
import { SEG, SEG_ON, SEG_OFF, PILL } from "./type";

type SP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };
type Gate = () => { ok: true } | { ok: false; why: string };
type F = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };

const PERIODS: [string, string][] = [["30", "30 days"], ["90", "90 days"], ["365", "A year"], ["730", "Two years"]];
const CHEVRON = <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-3 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"><path d="m6 9 6 6 6-6" /></svg>;

export function Conditions({ sp, fields, withData, views, member, gate, currency }: { sp: SP; fields: F[]; withData: Set<string>; views: { id: string; name: string }[]; member: boolean; gate: Gate; currency: string }) {
  const href = (patch: Partial<SP>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, view: undefined, ...patch })) if (v) u.set(k, String(v)); const q = u.toString(); return q ? `/prices?${q}` : "/prices"; };
  const days = sp.days ?? "365";
  const shown = fields.filter((f) => withData.has(f.id) || f.id === sp.field);
  const more = !!(sp.min || sp.max || (sp.currency && sp.currency !== "GBP"));
  const picked = sp.field ? fields.find((x) => x.id === sp.field) : null;
  return (
    <section aria-label="What the figures cover" className="arrive flex gap-x-3 gap-y-3 flex-wrap items-center min-w-0" style={{ "--delay": "100ms" } as React.CSSProperties}>
      <div role="group" aria-label="Period" className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
        {PERIODS.map(([v, l]) => {
          const on = days === v;
          return (
            <Link key={v} href={href({ days: v === "365" ? undefined : v })} scroll={false} aria-current={on ? "true" : undefined} className={`${SEG} ${on ? SEG_ON : SEG_OFF}`}>
              {on && <ActiveSlide id="price-period" color="var(--color-surface)" />}{l}
            </Link>
          );
        })}
      </div>
      <details className="group open:basis-full">
        <summary className={PILL}>
          {picked && <span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: picked.hue_solid }} />}
          {picked?.name ?? sp.field ?? "All fields"}
          {CHEVRON}
        </summary>
        <div role="group" aria-label="Field" className="flex gap-1.5 flex-wrap mt-3">
          <Chip href={href({ field: undefined })} active={!sp.field} slide="price-field">All fields</Chip>
          {shown.map((f) => <Chip key={f.id} href={href({ field: f.id })} active={sp.field === f.id} slide="price-field" tint={false} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }}>{f.name}</Chip>)}
        </div>
      </details>
      {views.length > 0 && (
        <div role="group" aria-label="Your saved views" className="flex gap-1.5 flex-wrap items-center">
          <span className="text-[13px] font-semibold text-ink-3">Saved</span>
          {views.map((v) => <Chip key={v.id} href={`/prices?view=${v.id}`} active={sp.view === v.id} tone="quiet">{v.name}</Chip>)}
        </div>
      )}
      <details className="group open:basis-full md:ml-auto open:ml-0" open={more}>
        <summary className={PILL}>
          <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
          More filters{more ? " · on" : ""}
          {CHEVRON}
        </summary>
        <div className="mt-3 rounded-[18px] bg-surface p-4 md:p-5 grid gap-4 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <Form action="/prices" scroll={false} className="grid gap-2 grid-cols-2 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end">
            {sp.field && <input type="hidden" name="field" value={sp.field} />}{sp.days && <input type="hidden" name="days" value={sp.days} />}
            <Field label="Smallest price"><Input name="min" defaultValue={sp.min ?? ""} inputMode="decimal" /></Field>
            <Field label="Largest price"><Input name="max" defaultValue={sp.max ?? ""} inputMode="decimal" /></Field>
            <Field label="Currency"><Select name="currency" defaultValue={currency}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Button type="submit" tone="dark">Show</Button>
          </Form>
          {member && (
            <div className="grid gap-3 border-t border-line pt-4">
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
