"use client";
// The Links head and adding someone (Checklist 93.1): the name of the page, and one button that opens a panel with three ways to add: on
// Pantara by @handle, not on Pantara by name with an email (they get an invitation) or a link, or your own code for them to scan. One way
// at a time (2026-12-19: both forms and the code stood above the links). Any door to #add opens it. The contacts list stays hidden
// (design/59): this is a small list of people, not an address book.
import { useEffect, useState } from "react";
import { Button, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { Icon, type IconName } from "@/ui/icons";
import { addSomeoneAction } from "@/app/_actions/synergy";
import "./links.css";

type Gate = { ok: true } | { ok: false; why: string };
type Way = "on" | "off" | "code";
const SEG = "flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-4 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

function CopyAddress({ url }: { url: string }) {
  const [said, setSaid] = useState<"copied" | "failed" | null>(null);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 1800); return () => clearTimeout(t); }, [said]);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setSaid("copied"); } catch { setSaid("failed"); } };
  return <><Button type="button" tone="line" size="sm" onClick={copy}>{said === "copied" && <Icon name="check" size={13} />}{said === "copied" ? "Copied" : "Copy link"}</Button><span className="sr-only" role="status">{said === "copied" ? "Link copied" : said === "failed" ? "The link could not be copied" : ""}</span></>;
}

export function AddSomeone({ gate, code, start = false }: { gate: Gate; code: { url: string; svg: string } | null; /** open from the first paint: nobody added and no links yet */ start?: boolean }) {
  const [open, setOpen] = useState(start);
  const [way, setWay] = useState<Way>("on");
  useEffect(() => { // #add from the invitation on a project, the empty list, a notification
    const sync = () => { if (window.location.hash === "#add") setOpen(true); };
    const first = window.setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => { window.clearTimeout(first); window.removeEventListener("hashchange", sync); };
  }, []);
  const ways: { id: Way; name: string; icon: IconName }[] = [{ id: "on", name: "On Pantara", icon: "people" }, { id: "off", name: "Invite", icon: "plus" }, ...(code ? [{ id: "code" as const, name: "Your code", icon: "phone" as const }] : [])];
  return (
    <section id="add" aria-label="Add someone" className="arrive grid scroll-mt-20 min-w-0">
      <header className="flex items-center justify-between gap-x-6 gap-y-3 flex-wrap">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Links</h1>
        <Button type="button" tone={open ? "line" : "brand"} aria-expanded={open} aria-controls="add-panel" onClick={() => setOpen(!open)}><Icon name={open ? "x" : "plus"} size={15} />{open ? "Close" : "Add someone"}</Button>
      </header>
      <div id="add-panel" className="syn-fold" data-open={open} inert={!open}><div><div className="syn-side mt-5 !gap-4 !p-4 sm:!p-5">
        <div role="group" aria-label="How to add them" className="flex gap-1 rounded-full bg-sunk p-1 w-full sm:w-fit">
          {ways.map((w) => <button key={w.id} type="button" aria-pressed={way === w.id} onClick={() => setWay(w.id)} className={`${SEG} ${way === w.id ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}><Icon name={w.icon} size={14} className="max-sm:hidden" />{w.name}</button>)}
        </div>
        {!gate.ok ? way !== "code" && <WhyNot why={gate.why} /> : <>
          <div hidden={way !== "on"}>
            <ActForm gate={gate} action={addSomeoneAction} submit="Add them" tone="brand" className="grid gap-x-3 gap-y-3 sm:grid-cols-2 items-end [&>div:last-child]:mt-1 [&>div:last-child]:sm:col-span-2">
              <Field label="Their @handle"><Input name="handle" maxLength={80} placeholder="@sol-okafor" required /></Field>
              <Field label="Where you met (private)"><Input name="metAt" maxLength={200} placeholder="A trade fair" /></Field>
            </ActForm>
          </div>
          <div hidden={way !== "off"}>
            <ActForm gate={gate} action={addSomeoneAction} submit="Add them" tone="brand" className="grid gap-x-3 gap-y-3 sm:grid-cols-2 items-end [&>div:last-child]:mt-1 [&>div:last-child]:sm:col-span-2">
              <Field label="Their name"><Input name="name" maxLength={120} required /></Field>
              <Field label="Email (sends an invitation)"><Input name="email" type="email" maxLength={254} /></Field>
              <Field label="Or their website"><Input name="link" type="url" maxLength={300} placeholder="https://" /></Field>
              <Field label="Where you met (private)"><Input name="metAt" maxLength={200} placeholder="A trade fair" /></Field>
            </ActForm>
          </div>
        </>}
        {code && (
          <div hidden={way !== "code"}><div className="flex items-center gap-5 flex-wrap max-sm:justify-center">
            <div className="size-[184px] bg-white rounded-[18px] p-3 shadow-[inset_0_0_0_1px_var(--color-line)] [&>svg]:w-full [&>svg]:h-full" role="img" aria-label="Your code: whoever scans it adds you" dangerouslySetInnerHTML={{ __html: code.svg }} />
            <div className="grid gap-3 max-sm:justify-items-center"><span className="font-display font-[800] text-[18px] tracking-[-0.025em]">Scan to add you</span><CopyAddress url={code.url} /></div>
          </div></div>
        )}
      </div></div></div>
    </section>
  );
}
