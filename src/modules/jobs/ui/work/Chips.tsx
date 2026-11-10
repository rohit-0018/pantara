// The page's one row of controls, as the prototype lays it out: a chip per band with its count on the left (counted by the same partition
// the bands are drawn from), the side switch and the keys on the right, then Export CSV and the rarely used "More filters" kept small.
import Link from "next/link";
import Form from "next/form";
import { Chip } from "@/ui/proto";
import { Select, Input } from "@/ui/prim";
import { STATE_LABEL } from "../../schema";
import { BANDS, type BandId, type WorkBoard } from "../../work-queries";
import { workHref, type WorkParams } from "./href";
import { Keys } from "./Keys";

/** The prototype's bands always show, at zero too, so the row (and the keys 1–9) keep their places; ours that it lacks show only when used. */
const ALWAYS = new Set<BandId>(["overdue", "week", "later", "frozen", "owed", "rest"]);

export function Chips({ b, sp, fields }: { b: WorkBoard; sp: WorkParams; fields: { id: string; name: string }[] }) {
  const narrowed = !!(sp.state || sp.field || sp.with || sp.from || sp.to);
  const keep = { ...sp, side: b.side };
  const shown = BANDS.filter((x) => ALWAYS.has(x.id) || b.counts[x.id] > 0 || b.band === x.id);
  const keys = [{ label: "Everything", href: workHref(keep, { band: undefined }) }, ...shown.map((x) => ({ label: x.label(b.side), href: workHref(keep, { band: x.id }) }))];
  const small = "cursor-pointer list-none inline-flex items-center min-h-8 px-3 rounded-full bg-sunk text-[12.5px] font-semibold text-ink-2 hover:bg-line";
  return (
    <div className="flex gap-x-3 gap-y-2.5 flex-wrap items-center justify-between">
      <nav aria-label="Bands" className="flex gap-2 flex-wrap min-w-0">
        <Chip href={workHref(keep, { band: undefined })} active={!b.band} slide="work-band" count={b.sideCount}>Everything</Chip>
        {shown.map((x) => (
          <Chip key={x.id} href={workHref(keep, { band: b.band === x.id ? undefined : x.id })} active={b.band === x.id} slide="work-band" count={b.counts[x.id]} className={b.counts[x.id] === 0 && b.band !== x.id ? "font-medium" : undefined} /* an empty band reads lighter by weight, not by fading under AA contrast */>
            <span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: x.hue }} />{x.label(b.side)}
          </Chip>
        ))}
      </nav>
      <div className="flex gap-2 flex-wrap items-center">
        <span role="group" aria-label="Side" className="inline-flex gap-1 p-1 rounded-full bg-surface">
          <Chip href={workHref({ ...sp, side: "held", band: undefined })} active={b.side === "held"} slide="work-side" count={b.heldLive}>You are doing</Chip>
          <Chip href={workHref({ ...sp, side: "issued", band: undefined })} active={b.side === "issued"} slide="work-side" count={b.issuedLive}>You are waiting on</Chip>
        </span>
        <Keys bands={keys} swap={workHref({ ...sp, side: b.side === "held" ? "issued" : "held", band: undefined })} />
        {b.side === "issued" && <Link href="/jobs/new" className={small}>Post a job</Link>}
        <a href={workHref({ state: sp.state, field: sp.field, with: sp.with, from: sp.from, to: sp.to, side: b.side, band: b.band ?? undefined }, {}, "/work/export")} download className={small}>Export CSV</a>
        {/* the filters open under the row on a phone, as a panel under their button on a wide screen, so the row stays one line */}
        <details className="group md:relative open:basis-full md:open:basis-auto" open={narrowed}>
          <summary className={small}>More filters{narrowed ? " · on" : ""}</summary>
          <Form action="/work" scroll={false} className="mt-2 grid gap-2 items-end sm:grid-cols-2 md:absolute md:right-0 md:z-20 md:w-[min(760px,calc(100vw-160px))] md:grid-cols-[repeat(5,minmax(0,1fr))_auto] md:rounded-[16px] md:bg-surface md:p-3 md:border md:border-line">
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
    </div>
  );
}
