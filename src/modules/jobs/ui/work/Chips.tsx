// The page's controls, collapsed so the row stays short (hamilton/uiexperiment): the bands become ONE picker (default Everything)
// and the side becomes ONE picker (default You are doing), instead of a long row of chips; Export CSV and More filters keep to the
// right. Every option is a real URL and every menu a <details>, so the controls work with no script.
import Link from "next/link";
import Form from "next/form";
import { cx } from "@/ui/proto";
import { Select, Input } from "@/ui/prim";
import { STATE_LABEL } from "../../schema";
import { BANDS, type BandId, type WorkBoard } from "../../work-queries";
import { workHref, type WorkParams } from "./href";
import { SideLink } from "./SideLink";
import { MenuRow } from "../market/MenuRow"; // same jobs module: the row whose menus shut on an outside press, on choosing, and when another opens
import { CapMeter } from "./Closing";

/** The prototype's bands always show, at zero too, so the picker (and the keys 1–9) keep their places; ours that it lacks show only when used. */
const ALWAYS = new Set<BandId>(["overdue", "week", "later", "frozen", "owed", "rest"]);

/** A compact dropdown: the current choice on the pill, the options in a panel below. Closes on escape or an outside press (MenuEscape). */
export function Picker({ label, children, right, wide }: { label: React.ReactNode; children: React.ReactNode; /** the panel opens leftward, for a pill at the row's end */ right?: boolean;
  /** a wider panel, for options of two lines (Saved: the saved searches) */ wide?: boolean }) {
  return (
    <details data-menu className="group sm:relative">
      <summary className="cursor-pointer list-none inline-flex items-center gap-2 min-h-9 px-4 rounded-full bg-surface text-ink text-[13px] font-semibold hover:bg-[color:var(--tint-brand)] group-open:bg-[color:var(--tint-brand)] [&::-webkit-details-marker]:hidden">
        {label}<span aria-hidden className="text-[10px] opacity-65 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className={cx("absolute z-30 mt-1.5 left-0 right-0 max-w-[calc(100vw-2rem)] rounded-[14px] bg-surface p-1.5 grid gap-px max-h-[360px] overflow-y-auto border border-line", wide ? "sm:w-[360px]" : "sm:min-w-[250px]", right ? "sm:left-auto sm:right-0" : "sm:right-auto")}>
        {children}
      </div>
    </details>
  );
}

/** One option in a picker; the picked one is persimmon with the ink literal (the night room flips --color-ink). */
export function Opt({ href, on, children, count, hue, side }: { href: string; on: boolean; children: React.ReactNode; count?: number; hue?: string;
  /** a choice of side: it switches inside My Work's view transition (./SideLink), as the door's tabs do */ side?: { now: string; to: "held" | "issued" } }) {
  const cls = cx("flex items-center gap-2.5 min-h-9 px-2.5 rounded-[10px] text-[13px] font-medium", on ? "bg-brand text-[#1b1420]" : "hover:bg-[color:var(--tint-brand)]");
  const body = (
    <>
      {hue && <span aria-hidden className="w-[3px] h-[12px] rounded-[2px] shrink-0" style={{ background: hue }} />}
      <span className="flex-1 min-w-0 truncate">{children}</span>
      {count !== undefined && <span className={cx("text-[12px] font-semibold tabular-nums", on ? "text-[#1b1420]" : "text-ink-2")}>{count}</span>}
    </>
  );
  if (side) return <SideLink href={href} now={side.now} to={side.to} className={cls}>{body}</SideLink>;
  return <Link href={href} scroll={false} aria-current={on ? "true" : undefined} className={cls}>{body}</Link>;
}

export function Chips({ b, sp, fields }: { b: WorkBoard; sp: WorkParams; fields: { id: string; name: string }[] }) {
  const narrowed = !!(sp.state || sp.field || sp.with || sp.from || sp.to);
  const keep = { ...sp, side: b.side };
  const shown = BANDS.filter((x) => ALWAYS.has(x.id) || b.counts[x.id] > 0 || b.band === x.id);
  const small = "cursor-pointer list-none inline-flex items-center min-h-9 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink";
  const curBand = b.band ? BANDS.find((x) => x.id === b.band) : null;
  return (
    <MenuRow className="flex gap-x-3 gap-y-2.5 flex-wrap items-center justify-between">
      <div className="flex gap-2 flex-wrap items-center min-w-0">
        {/* the bands in one picker: the current one on the pill with its colour and count, the rest in the panel */}
        <Picker label={<span className="inline-flex items-center gap-2">{curBand && <span aria-hidden className="w-[3px] h-[12px] rounded-[2px]" style={{ background: curBand.hue }} />}<span>{curBand ? curBand.label(b.side) : "Everything"}</span><span className="text-[12px] tabular-nums text-ink-2">{b.band ? b.counts[b.band] : b.sideCount}</span></span>}>
          <Opt href={workHref(keep, { band: undefined })} on={!b.band} count={b.sideCount}>Everything</Opt>
          {shown.map((x) => <Opt key={x.id} href={workHref(keep, { band: b.band === x.id ? undefined : x.id })} on={b.band === x.id} count={b.counts[x.id]} hue={x.hue}>{x.label(b.side)}</Opt>)}
        </Picker>
        {/* which side, also one picker */}
        <Picker label={<span className="inline-flex items-center gap-2"><span>{b.side === "held" ? "You are doing" : "You are waiting on"}</span><span className="text-[12px] tabular-nums text-ink-2">{b.side === "held" ? b.heldLive : b.issuedLive}</span></span>}>
          <Opt href={workHref({ ...sp, side: "held", band: undefined })} on={b.side === "held"} count={b.heldLive} side={{ now: b.side, to: "held" }}>You are doing</Opt>
          <Opt href={workHref({ ...sp, side: "issued", band: undefined })} on={b.side === "issued"} count={b.issuedLive} side={{ now: b.side, to: "issued" }}>You are waiting on</Opt>
        </Picker>
      </div>
      <div className="flex gap-2 flex-wrap items-center">
        {/* the plan cap rides here, beside the controls, rather than as a card of its own at the foot of the page */}
        {b.standing && <CapMeter s={b.standing} />}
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
    </MenuRow>
  );
}
