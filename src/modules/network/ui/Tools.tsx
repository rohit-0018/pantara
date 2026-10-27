// The map's toolbar (pantara1 network: the filters sit on the map, not in rows above it): a field chip applies at once and keeps the
// other filters; dates and the smallest job sit in one fold that opens on a light card inside the dark room.
import Form from "next/form";
import Link from "next/link";
import { Chip } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { CURRENCIES } from "@/core/money";

type SP = { field?: string; from?: string; to?: string; min?: string; cur?: string; path?: string };
type F = { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string };
const ALL = { solid: "var(--color-oink-2)", room: "var(--color-brand-deep2)", deep: "var(--color-brand)" }; // "every field" reads on the dark room

/** The smallest job as typed or sent in an address: an amount in minor units, or the sentence that refuses it (W3 QA2). */
export function smallestJob(v?: string): { minor?: bigint; why?: string } {
  if (!v) return {};
  const n = Number(String(v).replace(/[,£$€\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? { minor: BigInt(Math.round(n * 100)) } : { why: "Smallest job must be a number" };
}

export function Tools({ sp, fields, currency }: { sp: SP; fields: F[]; /** the smallest job is in this currency (Q23) */ currency: string }) {
  const href = (v: string | null) => { const q = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (val && key !== "field" && key !== "path") q.set(key, val); if (v) q.set("field", v); const t = q.toString(); return t ? `/network?${t}` : "/network"; };
  const more = !!(sp.from || sp.to || sp.min);
  return (
    <div className="grid gap-2 min-w-0">
      <div className="flex gap-1.5 items-center overflow-x-auto fade-x md:flex-wrap -mx-1 px-1 pb-1 md:pb-0 [&>*]:shrink-0" role="group" aria-label="Field">
        <Chip href={href(null)} active={!sp.field} hue={ALL}>Every field</Chip>
        {fields.map((f) => <Chip key={f.id} href={href(f.id)} active={sp.field === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }}>{f.name}</Chip>)}
      </div>
      <details className="group text-[13px] [&>summary::-webkit-details-marker]:hidden" open={more}>
        <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-8 px-3.5 rounded-full font-semibold border border-oline text-oink hover:bg-brand-deep2">More filters{more && " · on"}<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span></summary>
        <Form action="/network" scroll={false} className="mt-2 flex gap-2 flex-wrap items-end rounded-[18px] bg-surface text-ink p-4">
          {sp.field && <input type="hidden" name="field" value={sp.field} />}
          <Field label="From"><Input name="from" type="date" defaultValue={sp.from ?? ""} className="w-[170px]" /></Field>
          <Field label="To"><Input name="to" type="date" defaultValue={sp.to ?? ""} className="w-[170px]" /></Field>
          <Field label="Smallest job" error={smallestJob(sp.min).why}><Input name="min" type="number" min={0} step="any" defaultValue={sp.min ?? ""} placeholder="e.g. 500" inputMode="decimal" className="w-[140px]" /></Field>
          <Field label="In"><Select name="cur" defaultValue={currency} className="w-[110px]">{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
          <button className="rounded-full border border-line px-4 py-2.5 text-[13px] font-semibold hover:bg-sunk" type="submit">Apply</button>
        </Form>
      </details>
      {(sp.field || more) && <Link href="/network" scroll={false} className="underline text-[12.5px] w-fit text-oink-2">Clear filters</Link>}
    </div>
  );
}
