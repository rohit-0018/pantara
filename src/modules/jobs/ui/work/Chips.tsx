// The page's one filter: the side switch, a chip per band that has jobs in it (counted by the same partition the bands are drawn
// from), and the rarely used narrower filters (state, field, counterparty, posted dates) folded into one "More filters".
import Form from "next/form";
import Link from "next/link";
import { Chip } from "@/ui/proto";
import { Select, Input } from "@/ui/prim";
import { STATE_LABEL } from "../../schema";
import { BANDS, type WorkBoard } from "../../work-queries";
import { workHref, type WorkParams } from "./href";

export function Chips({ b, sp, fields }: { b: WorkBoard; sp: WorkParams; fields: { id: string; name: string }[] }) {
  const narrowed = !!(sp.state || sp.field || sp.with || sp.from || sp.to);
  const keep = { ...sp, side: b.side };
  return (
    <div className="grid gap-2.5">
      <div className="flex gap-2 flex-wrap items-center">
        <span role="group" aria-label="Side" className="inline-flex gap-1 p-1 rounded-full bg-surface">
          <Chip href={workHref({ ...sp, side: "held", band: undefined })} active={b.side === "held"} count={b.heldLive}>You are doing</Chip>
          <Chip href={workHref({ ...sp, side: "issued", band: undefined })} active={b.side === "issued"} count={b.issuedLive}>You are waiting on</Chip>
        </span>
        {b.side === "issued" && <Chip href="/jobs/new">Post a job</Chip>}
        <Chip href={workHref({ state: sp.state, field: sp.field, with: sp.with, from: sp.from, to: sp.to }, {}, "/work/export")} file>Export CSV</Chip>
        <details className="basis-full md:basis-auto" open={narrowed}>
          <summary className="cursor-pointer inline-flex items-center min-h-8 px-3.5 rounded-full bg-sunk text-[13px] font-semibold text-ink-2">More filters</summary>
          <Form action="/work" scroll={false} className="mt-2 grid sm:grid-cols-2 md:grid-cols-[repeat(5,minmax(0,1fr))_auto] gap-2 items-end">
            {b.side && <input type="hidden" name="side" value={b.side} />}
            {b.band && <input type="hidden" name="band" value={b.band} />}
            <Select key={`state:${sp.state ?? ""}`} name="state" defaultValue={sp.state ?? ""} aria-label="State"><option value="">Any state</option>{Object.entries(STATE_LABEL).filter(([k]) => k !== "draft").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            <Select key={`field:${sp.field ?? ""}`} name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
            <Input key={`with:${sp.with ?? ""}`} name="with" defaultValue={sp.with ?? ""} placeholder="Counterparty handle" aria-label="Counterparty" />
            <Input key={`from:${sp.from ?? ""}`} name="from" type="date" defaultValue={sp.from ?? ""} aria-label="Posted from" />
            <Input key={`to:${sp.to ?? ""}`} name="to" type="date" defaultValue={sp.to ?? ""} aria-label="Posted to" />
            <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Show</button>
          </Form>
        </details>
        {narrowed && <Link href={workHref({ side: sp.side, band: sp.band })} scroll={false} className="underline text-[12.5px]">Clear filters</Link>}
      </div>
      <nav aria-label="Bands" className="flex gap-2 flex-wrap">
        <Chip href={workHref(keep, { band: undefined })} active={!b.band} count={b.sideCount}>Everything</Chip>
        {/* a band that holds the whole side would repeat "Everything" with the same count (26 V-2) */}
        {BANDS.filter((x) => (b.counts[x.id] > 0 && (b.band || b.counts[x.id] < b.sideCount)) || b.band === x.id).map((x) => (
          <Chip key={x.id} href={workHref(keep, { band: b.band === x.id ? undefined : x.id })} active={b.band === x.id} count={b.counts[x.id]}>
            <span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: x.hue }} />{x.label(b.side)}
          </Chip>
        ))}
      </nav>
    </div>
  );
}
