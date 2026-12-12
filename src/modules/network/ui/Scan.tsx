// The Network's scans (client status 2026-12-07: "scans for suppliers, partners and opportunities"): who does what the company buys, who
// buys what it does, who does both, and the open Market jobs in its fields, each with the reasons it was found. Read from Pantara's own
// rows, so nothing here is guessed. A company two or three steps out links to the path finder, where the introduction is asked for.
import Link from "next/link";
import { H, Label, Money, Empty } from "@/ui/proto";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { Faced } from "@/ui/FaceName";
import { fmtDate, fmtDateTime } from "@/core/when";
import type { Actor } from "@/core/session";
import type { ScanItem, ScanKind, ScanRead, ScanView } from "../scan-queries";

const panel = "rounded-[20px] bg-surface p-5 grid gap-3 content-start min-w-0";
const many = (k: number, one: string, more = `${one}s`) => `${k} ${k === 1 ? one : more}`;
/** "Design", "Design and Legal", "Design, Legal and Front End"; past `max`, the rest are counted: a company listing ten fields ran on for
 *  two lines (live 2026-12-12). One more than `max` is named, never "and 1 more". */
export const andList = (xs: string[], max = Infinity) => {
  const shown = xs.length > max + 1 ? [...xs.slice(0, max), `${xs.length - max} more`] : xs;
  return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
};
/** How many fields one reason names before it counts the rest. */
export const NAMED = 3;

/** Why one finding was found, in plain sentences; every one is a fact read from rows. */
export function reasonsOf(i: ScanItem, names: (ids: string[]) => string): string[] {
  const out: string[] = [];
  if (i.kind === "opening") {
    const y = i.yours ?? { delivered: 0, listed: false };
    out.push(y.delivered ? `You delivered ${many(y.delivered, "job")} in ${names(i.buys)}` : `${names(i.buys)} is on your record`);
  } else {
    if (i.supplies.length && (i.delivered || i.lists)) out.push(i.delivered ? `Delivered ${many(i.delivered, "job")} in ${names(i.supplies)}, confirmed by both sides` : `Lists ${names(i.supplies)} on their record`);
    if (i.buys.length && (i.posted || i.looking)) out.push(i.posted ? `Posted ${many(i.posted, "job")} in ${names(i.buys)} this year` : `Their record says they are looking for ${names(i.buys)}`);
  }
  const opening = i.kind === "opening";
  if (i.hops === 1) out.push(opening ? "Posted by a company you have worked with" : "You have worked with them");
  else if ((i.hops === 2 || i.hops === 3) && i.via) out.push(`${opening ? "Its poster is " : ""}${i.hops === 2 ? "one introduction" : "two introductions"} away, through ${i.via.name}`);
  if (i.mutuals) out.push(`${many(i.mutuals, "company", "companies")} you have worked with ${i.mutuals === 1 ? "has" : "have"} worked with them too`);
  if (i.available) out.push("Says it is free for work now");
  return out.map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}

const SECTIONS: { kind: ScanKind; title: string; sub: string }[] = [
  { kind: "supplier", title: "Suppliers", sub: "Companies that do what you buy" },
  { kind: "partner", title: "Partners", sub: "Each of you does what the other buys" },
  { kind: "opening", title: "Open jobs for you", sub: "On the Market now, in fields you do" },
  { kind: "buyer", title: "Buyers", sub: "Companies that buy what you do" },
];

/** What an empty section says: what to add when the scan had nothing to read, else that nobody matched yet. */
export function emptyOf(kind: ScanKind, read: ScanRead, names: (ids: string[]) => string): string {
  const does = read.does.map((d) => d.field), buys = read.buys.map((b) => b.field);
  const tick = "Tick the fields you work in on Settings, and they show here.";
  if (kind === "supplier") return buys.length ? `Nobody in the directory does ${names(buys)} yet.` : "Post a job, or say on Settings what you are looking for, and suppliers show here.";
  if (kind === "partner") return does.length && buys.length ? "Nobody yet both does what you buy and buys what you do." : "A partner does what you buy and buys what you do, so the scan needs both.";
  if (kind === "opening") return does.length ? `No open job in ${names(does)} that you have not answered.` : tick;
  return does.length ? `Nobody has posted work in ${names(does)} this year or says they are looking for it.` : tick;
}

/** What the scan read, said once above the findings. */
export function readOf(read: ScanRead, names: (ids: string[]) => string): string {
  const does = read.does.map((d) => `${names([d.field])} (${d.delivered ? `${d.delivered} delivered` : "on your record"})`);
  const buys = read.buys.map((b) => `${names([b.field])} (${b.posted ? `${b.posted} posted this year` : "on your record"})`);
  return `What you do: ${does.length ? andList(does) : "nothing yet"}. What you buy: ${buys.length ? andList(buys) : "nothing yet"}.`;
}

function Item({ i, names, tz }: { i: ScanItem; names: (ids: string[]) => string; tz: Actor["settings"] }) {
  const reasons = reasonsOf(i, names);
  return (
    <li className="rounded-[16px] bg-sunk px-4 py-3 grid gap-1.5 min-w-0">
      <div className="flex items-baseline justify-between gap-3 min-w-0">
        {i.job
          ? <Link href={`/jobs/${i.job.code}`} className="font-semibold hover:underline min-w-0 truncate">{i.job.title}</Link>
          : i.company && <Link href={`/record/${i.company.handle}`} className="font-semibold hover:underline min-w-0 truncate"><Faced face={i.company.face}>{i.company.name}</Faced></Link>}
        {i.fresh && <span className="shrink-0 rounded-full bg-brand-deep text-oink px-2 py-0.5 text-[11px] font-semibold">New</span>}
      </div>
      {i.job && (
        <span className="text-[12.5px] text-ink-2 flex gap-x-1.5 flex-wrap items-baseline">
          <Money minor={i.job.price} currency={i.job.currency} size={13} />
          <span>· posted by <Faced face={i.job.poster_face}>{i.job.poster_name}</Faced>{i.job.deadline && ` · due ${fmtDate(i.job.deadline, tz)}`}</span>
        </span>
      )}
      {i.company && (i.company.trade || i.company.location) && <span className="text-[12.5px] text-ink-2">{[i.company.trade, i.company.location].filter(Boolean).join(" · ")}</span>}
      <ul className="grid gap-0.5 text-[12.5px] text-ink-2">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      {i.company && (i.hops === 2 || i.hops === 3) && <Link href={`/network?path=${encodeURIComponent(`@${i.company.handle}`)}#path`} className="text-[12.5px] underline justify-self-start">Ask for an introduction</Link>}
    </li>
  );
}

/** The weekly scan, on or off, and who hears about it (client status 2026-12-07, always-on monitoring). */
export function Weekly({ watch, action, gate, tz, me }: { watch: { next_at: Date | string; person_id: string; person_name: string | null } | null; /** the viewer's person id: "You are told" when it is theirs */ me: string; action: FormAction; gate: { ok: true } | { ok: false; why: string }; tz: Actor["settings"] }) {
  return (
    <div className="flex items-center gap-x-4 gap-y-2 flex-wrap rounded-[16px] bg-surface px-4 py-3 text-[13px]">
      <span className="text-ink-2 min-w-0">{watch
        ? <>Scanned every week, next on <b className="text-ink">{fmtDate(watch.next_at, tz)}</b>. {watch.person_id === me ? "You are" : `${watch.person_name ?? "The member who switched it on"} is`} told when it finds something new.</>
        : "Scan every week, and be told when a new supplier, partner, buyer or open job turns up."}</span>
      <ActForm gate={gate} action={action} submit={watch ? "Stop weekly scans" : "Scan every week"} tone="line" follow={false} className="ml-auto">
        {watch ? null : <input type="hidden" name="on" value="on" />}
      </ActForm>
    </div>
  );
}

export function Scan({ view, action, gate, tz, weekly }: { view: ScanView | null; action: FormAction; gate: { ok: true } | { ok: false; why: string }; tz: Actor["settings"]; /** the weekly switch, drawn under the heading */ weekly?: React.ReactNode }) {
  const names = (ids: string[]) => andList(ids.map((id) => view?.fields.get(id)?.name ?? id), NAMED);
  return (
    <section id="scan" className="grid gap-4 scroll-mt-20">
      <H
        sub={view ? `Last scanned ${fmtDateTime(view.at, tz)}${view.weekly ? ", by the weekly scan" : ""}.` : "Suppliers, partners, buyers and open jobs, found from who does what on Pantara and the open Market. Nothing is guessed: each one says why it was found."}
        right={<ActForm gate={gate} action={action} submit={view ? "Scan again" : "Scan now"} busy="Reading the directory and the Market" follow={false}>{null}</ActForm>}
      >Scans</H>
      {view && <p className="text-[12.5px] text-ink-2 max-w-[110ch] -mt-2">{readOf(view.read, names)}</p>}
      {weekly}
      {view && (
        <div className="grid gap-3.5 md:grid-cols-2 items-start">
          {SECTIONS.map((s) => {
            const items = view.items.filter((i) => i.kind === s.kind);
            return (
              <div key={s.kind} className={panel}>
                <Label>{s.title} · {items.length}</Label>
                <span className="text-[12.5px] text-ink-3 -mt-2">{s.sub}</span>
                {items.length === 0 ? <Empty title="None yet">{emptyOf(s.kind, view.read, names)}</Empty>
                  : <ul className="grid gap-2">{items.map((i) => <Item key={i.job ? `job:${i.job.id}` : `co:${i.company?.id}`} i={i} names={names} tz={tz} />)}</ul>}
              </div>
            );
          })}
        </div>
      )}
      {view && <span className="text-[12.5px] text-ink-3">Reach is counted over real work, as far as your plan goes ({many(view.read.depth, "step")}). A company that hides its fields is found only on work it delivered or posted.</span>}
    </section>
  );
}
