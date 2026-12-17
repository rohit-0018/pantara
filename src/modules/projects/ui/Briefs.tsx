// Briefs and alerts, for the top of the project page (Checklist 38, 39, 61): the latest weekly brief with every line a link to where it
// came from, the daily brief's switch, and the alert switches with what each waits on. They arrive in the app, by email and on Telegram
// once it is linked. The owner sets the switches; anyone else on the company reads them and is told why not.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { fmt, toInputString, CURRENCIES } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { setBriefsAction, setAlertAction } from "@/app/_actions/briefs";
import { SECTION_WORDS, type BriefLine, type BriefSection } from "../briefs";
import type { AlertView, BriefView, BriefsRead } from "../brief-queries";

const OWNER_ONLY = "Only an owner changes a project's briefs and alerts.";
const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";

function Lines({ lines }: { lines: BriefLine[] }) {
  const sections = (Object.keys(SECTION_WORDS) as BriefSection[]).map((s) => ({ s, ls: lines.filter((l) => l.section === s) })).filter((x) => x.ls.length);
  return (
    <div className="grid gap-2.5 sm:grid-cols-3">
      {sections.map(({ s, ls }) => (
        <div key={s} className="grid content-start gap-1">
          <h4 className="text-[12px] font-semibold uppercase tracking-[.06em] text-ink-3">{SECTION_WORDS[s]}</h4>
          <ul className="grid gap-1">{ls.map((l, i) => <li key={i} className="text-[13px] leading-[1.4]"><Link href={l.href} className="underline decoration-line underline-offset-2 hover:decoration-ink">{l.text}</Link></li>)}</ul>
        </div>
      ))}
    </div>
  );
}

function Switch({ projectId, which, on, label }: { projectId: string; which: "weekly" | "daily"; on: boolean; label: string }) {
  return (
    <ActForm action={setBriefsAction} submit={on ? `Switch off the ${label}` : `Switch on the ${label}`} tone="quiet" follow={false} fleeting className="[&>div]:mt-0">
      <input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="which" value={which} /><input type="hidden" name="on" value={on ? "off" : "on"} />
    </ActForm>
  );
}

function Brief({ b, title, empty, tz }: { b: BriefView; title: string; empty: string; tz?: Fmt }) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${b.on ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-3"}`}>{b.on ? "On" : "Off"}</span>
        {b.latest && <span className="text-[12px] text-ink-3">{fmtDate(b.latest.at, tz ?? null)}</span>}
      </div>
      {b.latest?.lines.length ? <Lines lines={b.latest.lines} /> : <p className="text-[13px] text-ink-3">{b.latest ? "Nothing moved in that period." : empty}</p>}
    </div>
  );
}

function AlertRow({ a, projectId, canSet }: { a: AlertView; projectId: string; canSet: boolean }) {
  return (
    <li className="rounded-[12px] bg-paper p-2.5 grid gap-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-[13.5px] font-semibold">{a.label}</span>
        <span className="text-[12px] text-ink-3">{a.says}{a.kind === "cash_low" && a.thresholdMinor !== null && a.currency ? `, below ${fmt(a.thresholdMinor, a.currency)}` : ""}</span>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${a.on ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-3"}`}>{a.on ? "On" : "Off"}</span>
      </div>
      {a.needs && <p className="text-[12px] text-held-deep">{a.needs}</p>}
      {canSet && (a.kind === "cash_low" && !a.on
        ? <ActForm action={setAlertAction} submit="Switch on" tone="quiet" follow={false} keep className="flex flex-wrap items-end gap-2 [&>div]:mt-0">
            <input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="kind" value={a.kind} /><input type="hidden" name="on" value="on" />
            <label className="grid gap-1"><span className="text-[12px] font-semibold">Below</span><input name="threshold" inputMode="decimal" required placeholder="5000" defaultValue={a.thresholdMinor !== null ? toInputString(a.thresholdMinor) : ""} className={`${field} w-28`} /></label>
            <select name="currency" aria-label="Currency" defaultValue={a.currency ?? "GBP"} className={field}>{CURRENCIES.filter((c) => c !== "USDC").map((c) => <option key={c}>{c}</option>)}</select>
          </ActForm>
        : <ActForm action={setAlertAction} submit={a.on ? "Switch off" : "Switch on"} tone="quiet" follow={false} fleeting className="[&>div]:mt-0">
            <input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="kind" value={a.kind} /><input type="hidden" name="on" value={a.on ? "off" : "on"} />
            {a.thresholdMinor !== null && <input type="hidden" name="threshold" value={toInputString(a.thresholdMinor)} />}{a.currency && <input type="hidden" name="currency" value={a.currency} />}
          </ActForm>)}
    </li>
  );
}

/** The project's briefs and alerts; `read` from briefsOf(viewer, projectId). Renders nothing for a reader who is not on the company. */
export function Briefs({ read, tz }: { read: BriefsRead | null; tz?: Fmt }) {
  if (!read) return null;
  return (
    <section id="briefs" aria-labelledby="briefs-h" className="rounded-[18px] border border-line bg-surface p-4 grid gap-4 scroll-mt-20">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="briefs-h" className="text-[17px] font-semibold">Briefs and alerts</h2>
        <p className="text-[12.5px] text-ink-3">In the app and by email{read.telegram ? ", and on your Telegram" : ""}.{!read.telegram && <> <Link href="/settings#connections" className="underline">Link Telegram</Link> to get them there too.</>}</p>
      </div>
      <Brief b={read.weekly} title="Weekly brief" tz={tz} empty={read.weekly.on ? "Your first weekly brief comes on Monday morning: results, money, and what is happening next week." : "The weekly brief is off."} />
      <div className="grid gap-2 border-t border-line pt-3">
        <Brief b={read.daily} title="Daily brief" tz={tz} empty={read.daily.on ? "Your first daily brief comes tomorrow morning: what changed and anything urgent." : "Each morning, what changed in the last day and anything urgent. Off until you switch it on."} />
      </div>
      {read.canSet ? <div className="flex flex-wrap gap-2"><Switch projectId={read.projectId} which="weekly" on={read.weekly.on} label="weekly brief" /><Switch projectId={read.projectId} which="daily" on={read.daily.on} label="daily brief" /></div> : <WhyNot why={OWNER_ONLY} />}
      <details className="border-t border-line pt-3 max-md:[&_summary]:min-h-11 max-md:[&_summary]:py-3">
        <summary className="cursor-pointer text-[14px] font-semibold">Alerts · {read.alerts.filter((a) => a.on).length} on</summary>
        <p className="text-[12.5px] text-ink-3 mt-1.5">Told the moment it happens, to the owner.</p>
        <ul className="grid gap-2 mt-2">{read.alerts.map((a) => <AlertRow key={a.kind} a={a} projectId={read.projectId} canSet={read.canSet} />)}</ul>
      </details>
      {read.recent.length > 0 && <div className="grid gap-1 border-t border-line pt-3" aria-live="polite">
        <h3 className="text-[13px] font-semibold">Last alerts</h3>
        <ul className="grid gap-1">{read.recent.map((r, i) => <li key={i} className="text-[13px]"><Link href={r.href} className="underline decoration-line underline-offset-2">{r.title}</Link> <span className="text-[12px] text-ink-3">{fmtDate(r.at, tz ?? null)}</span></li>)}</ul>
      </div>}
    </section>
  );
}
