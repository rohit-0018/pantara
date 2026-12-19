"use client";
// The invoices as a book (the owner 2026-12-07: "use your creativity", of the plain list): the invoices by month in the wide column, each
// led by the other company's mark, and beside them the invoice picked drawn as its paper, with its stamp, who billed whom, the line and
// the amount, and the two ways out of it (the PDF, the invoice's own page). Sent, received or all, and a search over number, title and
// company. With no room for the paper (under 1280) a row opens the invoice's page; a new-tab press always does.
import Link from "next/link";
import { useState } from "react";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { Faced } from "@/ui/FaceName";
import { CHIP, H2, COUNT } from "./tones";
import "./money-depth.css";

type Party = { name: string; face: string | null };
export type InvoiceLine = {
  id: string; number: string;
  /** what it is for, in a few words: the job's title, or the kind of fee */ what: string;
  /** the same as the invoice's own line reads it */ line: string;
  /** "Invoice", "Platform fee invoice" or "Raise fee invoice" */ label: string;
  /** this company issued it */ sent: boolean;
  /** null: Pantara */ from: Party | null; to: Party;
  amount: string; state: string; stateWord: string;
  issued: string | null; paid: string | null;
  /** the month it is filed under, in words */ month: string;
};

const FILTERS = [{ id: "all", name: "All" }, { id: "sent", name: "Sent" }, { id: "received", name: "Received" }] as const;
type Show = (typeof FILTERS)[number]["id"];
const STATE_CHIP: Record<string, string> = { paid: "bg-verified-room text-verified-deep", issued: "bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink" };
const initials = (name: string) => name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";
const SEG = "shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

/** The other side of an invoice as a square: Pantara's own mark, or the company's letters, green when the money comes to this company. */
function Tile({ i }: { i: InvoiceLine }) {
  const other = i.sent ? i.to : i.from;
  if (!other) return <Mark size={40} />;
  return <span aria-hidden className={`grid place-items-center size-10 shrink-0 rounded-[12px] text-[12.5px] font-bold ${i.sent ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink"}`}>{initials(other.name)}</span>;
}

export function InvoiceBook({ invoices }: { invoices: InvoiceLine[] }) {
  const [show, setShow] = useState<Show>("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const needle = q.trim().toLowerCase();
  const rows = invoices.filter((i) => (show === "all" || (show === "sent") === i.sent)
    && (!needle || `${i.number} ${i.what} ${i.from?.name ?? "Pantara"} ${i.to.name}`.toLowerCase().includes(needle)));
  const on = rows.find((i) => i.id === picked) ?? rows[0] ?? null;
  const n: Record<Show, number> = { all: invoices.length, sent: invoices.filter((i) => i.sent).length, received: invoices.filter((i) => !i.sent).length };
  // the rows come newest first: consecutive rows of one month are one group
  const months: { month: string; rows: InvoiceLine[] }[] = [];
  for (const i of rows) { const last = months.at(-1); if (last?.month === i.month) last.rows.push(i); else months.push({ month: i.month, rows: [i] }); }
  // beside the list the paper shows the invoice, so a plain press picks it; with no paper, or asked for a new tab, the link is a link
  const pick = (e: React.MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !window.matchMedia("(min-width: 1280px)").matches) return;
    e.preventDefault(); setPicked(id);
  };
  return (
    <section id="invoices" aria-labelledby="invoices-h" className="grid gap-5 scroll-mt-20 min-w-0">
      <div className="flex items-center justify-between gap-x-4 gap-y-3 flex-wrap">
        <h2 id="invoices-h" className={H2}>Invoices <span className={COUNT}>{invoices.length}</span></h2>
        <div className="flex items-center gap-2 flex-wrap">
          <div role="group" aria-label="Which invoices" className="flex gap-1 rounded-full bg-sunk p-1">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={show === f.id} onClick={() => setShow(f.id)} className={`${SEG} ${show === f.id ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>
                {f.name}<span className={`tabular-nums rounded-full px-1.5 text-[11px] ${show === f.id ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{n[f.id]}</span>
              </button>
            ))}
          </div>
          <label className="relative block">
            <span className="sr-only">Search invoices</span>
            <span aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none"><Icon name="search" size={15} /></span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" maxLength={80}
              className="h-10 w-[190px] max-w-full rounded-full bg-surface pl-10 pr-4 text-[13.5px] text-ink placeholder:text-ink-3 shadow-[inset_0_0_0_1px_var(--color-line)] outline-none transition-shadow focus-visible:shadow-[inset_0_0_0_1.5px_var(--color-ink)]" />
          </label>
        </div>
      </div>

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_400px] items-start min-w-0">
        <div className="grid gap-5 min-w-0">
          {months.length === 0 && <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">No invoices match.</p>}
          {months.map((m) => (
            <div key={m.month} className="grid gap-2 min-w-0">
              <h3 className="px-1 text-[12.5px] font-semibold text-ink-2">{m.month}</h3>
              <ul className="rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden grid">
                {m.rows.map((i) => (
                  <li key={i.id} className="border-b border-line last:border-0 min-w-0">
                    <div className="inv-row grid grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3.5 px-4 md:px-5 py-3.5" data-on={on?.id === i.id || undefined}>
                      <Tile i={i} />
                      {/* the whole row is the link (its ::after covers it); the PDF button sits above it */}
                      <Link href={`/money/invoices/${i.number}`} onClick={(e) => pick(e, i.id)} className="grid gap-0.5 min-w-0 outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-ink)]">
                        <span className="text-[14.5px] font-semibold text-ink sm:truncate">{i.what}</span>
                        <span className="text-[12.5px] text-ink-2 sm:truncate">{i.number} · {i.sent ? <>to <Faced face={i.to.face}>{i.to.name}</Faced></> : <>from {i.from ? <Faced face={i.from.face}>{i.from.name}</Faced> : "Pantara"}</>}{i.issued && <> · {i.issued}</>}</span>
                      </Link>
                      <span className="grid justify-items-end gap-1 shrink-0">
                        <b className={`font-display font-[800] text-[17px] tracking-[-0.03em] tabular-nums whitespace-nowrap ${i.state === "void" ? "line-through text-ink-3" : "text-ink"}`}>{i.amount}</b>
                        <span className={`${CHIP} ${STATE_CHIP[i.state] ?? "bg-sunk text-ink-2"}`}>{i.stateWord}</span>
                      </span>
                      <a href={`/money/invoices/${i.number}/pdf`} download aria-label={`PDF of ${i.number}`} title="Download PDF"
                        className="max-sm:hidden relative z-[1] grid place-items-center size-9 shrink-0 rounded-full text-ink-2 outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)] hover:text-ink">
                        <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* the invoice picked, as its paper: it unfolds again each time another is picked (the key) */}
        <aside aria-label="The invoice picked" className="max-xl:hidden sticky top-[76px] min-w-0">
          {on && (
            <div key={on.id} className="m-paper p-6 pt-8 grid gap-5">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-ink"><Mark size={24} />Pantara</span>
                <span className="inv-stamp" data-state={on.state}>{on.stateWord}</span>
              </div>
              <div className="grid gap-1.5 min-w-0">
                <span className="text-[12.5px] font-semibold text-ink-3">{on.label}</span>
                <b className="font-display font-[800] text-[24px] tracking-[-0.03em] leading-none text-ink [overflow-wrap:anywhere]">{on.number}</b>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-[13.5px]">
                <div className="grid gap-0.5 min-w-0"><dt className="text-[12px] font-semibold text-ink-3">From</dt><dd className="font-semibold text-ink [overflow-wrap:anywhere]">{on.from ? <Faced face={on.from.face}>{on.from.name}</Faced> : "Pantara"}</dd></div>
                <div className="grid gap-0.5 min-w-0"><dt className="text-[12px] font-semibold text-ink-3">To</dt><dd className="font-semibold text-ink [overflow-wrap:anywhere]"><Faced face={on.to.face}>{on.to.name}</Faced></dd></div>
                <div className="grid gap-0.5"><dt className="text-[12px] font-semibold text-ink-3">Issued</dt><dd className="text-ink">{on.issued ?? "Not yet"}</dd></div>
                <div className="grid gap-0.5"><dt className="text-[12px] font-semibold text-ink-3">{on.state === "void" ? "Cancelled" : "Paid"}</dt><dd className="text-ink">{on.state === "void" ? "Void" : on.paid ?? "Not yet"}</dd></div>
              </dl>
              <div className="grid gap-3 border-t border-dashed border-line pt-4">
                <div className="flex items-baseline justify-between gap-4 text-[13.5px]">
                  <span className="text-ink min-w-0 [overflow-wrap:anywhere]">{on.line}</span>
                  <span className="shrink-0 tabular-nums text-ink-2">{on.amount}</span>
                </div>
                <div className="m-total rounded-[12px] flex items-baseline justify-between gap-4 px-4 py-3">
                  <span className="text-[14px] font-bold text-ink">Amount</span>
                  <b className={`font-display font-[800] text-[24px] tracking-[-0.03em] tabular-nums ${on.state === "void" ? "line-through text-ink-3" : "text-ink"}`}>{on.amount}</b>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <ButtonLink href={`/money/invoices/${on.number}/pdf`} tone="brand" file className="w-full">Download PDF</ButtonLink>
                <ButtonLink href={`/money/invoices/${on.number}`} tone="line" className="w-full">Open invoice</ButtonLink>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
