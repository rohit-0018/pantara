// A project's budget pots (Checklist 45): each pot's size and what is committed, held, spent and left, at the full price the buyer pays (the
// job's price plus Pantara's fee, from posting), the credits its plan used, a warning at 80%, and the project's total. The owner sets
// anything; a manager up to what the owner allows; every change is listed with who made it, and the owner can undo it (item 15).
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { fmt, toInputString, CURRENCIES } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { setPotAction, removePotAction, undoPotChangeAction, setManagerLimitAction, keepPotAction } from "@/app/_actions/projects";
import type { PotView, PotChange } from "../pot-queries";

type Gate = { ok: true } | { ok: false; why: string };
type Read = { pots: PotView[]; total: Record<string, { size: bigint; used: bigint; left: bigint }>; free: { id: string; title: string }[]; hasRest: boolean; managersUpTo: { minor: bigint; currency: string }; changes: PotChange[] };

/** The Fold's one line: the project's total, per currency. */
export function potsLine(r: Read): string {
  const t = Object.entries(r.total);
  const suggested = r.pots.filter((p) => p.suggested).length;
  if (!t.length) return suggested ? `${suggested} suggested from the plan · keep it to count` : "No pots yet · Pantara asks before every spend";
  return t.map(([c, v]) => `${fmt(v.left < 0n ? 0n : v.left, c)} left of ${fmt(v.size, c)}`).join(" · ");
}

const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";
function PotFields({ projectId, pot, free, hasRest }: { projectId: string; pot?: PotView; free: Read["free"]; hasRest: boolean }) {
  return (
    <>
      <input type="hidden" name="projectId" value={projectId} />
      {pot && <input type="hidden" name="potId" value={pot.id} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Name</span><input name="name" required maxLength={60} defaultValue={pot?.name ?? ""} placeholder="Marketing" className={field} /></label>
        <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Covers</span>
          <select name="planId" defaultValue={pot ? pot.planId ?? "rest" : free[0]?.id ?? "rest"} className={field}>
            {pot?.planId && <option value={pot.planId}>{pot.planTitle ?? "This plan"}</option>}
            {free.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            {(!hasRest || (pot && !pot.planId)) && <option value="rest">The rest of the project</option>}
          </select></label>
        <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Most it may spend</span>
          <span className="flex gap-1.5"><input name="size" required inputMode="decimal" defaultValue={pot ? toInputString(pot.figures.size) : ""} placeholder="300" className={`${field} flex-1`} />
            <select name="currency" defaultValue={pot?.currency ?? "GBP"} className={field}>{CURRENCIES.filter((c) => c !== "USDC").map((c) => <option key={c}>{c}</option>)}</select></span></label>
        <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Each</span>
          <select name="period" defaultValue={pot?.period ?? "month"} className={field}><option value="month">Month</option><option value="once">Once, for the whole project</option></select></label>
        <label className="grid gap-1 sm:col-span-2"><span className="text-[12.5px] font-semibold">Pantara AI may spend up to this per item without asking</span>
          <input name="askAbove" inputMode="decimal" defaultValue={pot && pot.askAbove > 0n ? toInputString(pot.askAbove) : ""} placeholder="0: always ask" className={field} />
          <span className="text-[12px] text-ink-3">Price plus Pantara&rsquo;s fee. Left at 0, Pantara asks before every spend.</span></label>
        <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" name="carryOver" defaultChecked={pot?.carryOver ?? false} /> Carry unspent money over to next month</label>
      </div>
    </>
  );
}

const cell = (label: string, v: bigint, c: string) => <span className="grid"><span className="text-[11.5px] text-ink-3">{label}</span><span className="text-[13.5px] font-semibold tabular-nums">{fmt(v, c)}</span></span>;

export function Pots({ projectId, read, canSet, isOwner, gate, tz }: { projectId: string; read: Read; canSet: boolean; isOwner: boolean; gate: () => Gate; tz?: Fmt }) {
  const canAdd = read.free.length > 0 || !read.hasRest;
  return (
    <div className="grid gap-3 max-md:[&_summary]:min-h-11 max-md:[&_summary]:py-3">{/* 44 px to touch on a phone (QA 15 Dec Q15-19) */}
      <p className="text-[13px] text-ink-2 leading-[1.4]">A pot is the most this project spends on people&rsquo;s work and ads, one per plan. Pantara holds no money in it: money is held for each job once someone is hired. A job counts from when it is posted, at its price plus Pantara&rsquo;s fee. Credits come from your monthly allowance; each pot shows what its plan used.</p>
      {read.pots.length > 0 && <ul className="grid gap-2">{read.pots.map((p) => { const f = p.figures; const room = f.size + f.carried; return (
        <li key={p.id} className="rounded-[14px] bg-paper p-3.5 grid gap-2.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[14px] font-semibold">{p.name}</span>
            <span className="text-[12.5px] text-ink-3">{p.planTitle ?? "The rest of the project"} · {fmt(f.size, p.currency)}{p.period === "month" ? " a month" : " in all"}{f.carried > 0n ? ` + ${fmt(f.carried, p.currency)} carried over` : ""}</span>
            {p.suggested && <span className="ml-auto rounded-full bg-sunk px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-2">Suggested</span>}
            {!p.suggested && f.warn && <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${f.over ? "bg-disputed-room text-disputed-deep" : "bg-held-room text-held-deep"}`}>{f.over ? "Over" : `${Math.round(f.share * 100)}% used`}</span>}
          </div>
          <div aria-hidden className="h-1.5 rounded-full bg-sunk overflow-hidden"><div className={`h-full ${f.over ? "bg-disputed" : f.warn ? "bg-held" : "bg-verified"}`} style={{ width: `${Math.min(100, Math.round(f.share * 100))}%` }} /></div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {cell("Committed", f.committed, p.currency)}{cell("Held", f.held, p.currency)}{cell("Spent", f.spent, p.currency)}{cell("Left", f.left < 0n ? 0n : f.left, p.currency)}
            <span className="grid"><span className="text-[11.5px] text-ink-3">Credits used</span><span className="text-[13.5px] font-semibold tabular-nums">{p.credits}</span></span>
          </div>
          <p className="text-[12px] text-ink-3">{p.askAbove > 0n ? `Pantara AI may spend up to ${fmt(p.askAbove, p.currency)} per item without asking.` : "Pantara asks before every spend."}{p.carryOver ? " Unspent money carries over." : ""}{f.otherCurrency ? ` ${f.otherCurrency} job${f.otherCurrency === 1 ? " is" : "s are"} in another currency and not counted.` : ""}{room === 0n && f.used > 0n ? " The pot is set to nothing." : ""}</p>
          {p.suggested && <div className="grid gap-2 rounded-[12px] border border-dashed border-line p-3">
            <p className="text-[12.5px] text-ink-2">Suggested from the plan: its jobs with Pantara&rsquo;s fee, once. It counts for nothing until you keep it, or save it under Change: no warning, and no Rule starts work within it.</p>
            {canSet && <ActForm gate={gate()} action={keepPotAction} submit="Keep this pot" tone="dark" follow={false} className="[&>div]:mt-0"><input type="hidden" name="potId" value={p.id} /></ActForm>}
          </div>}
          {canSet && <details className="text-[13px]"><summary className="cursor-pointer font-semibold text-ink-2">Change</summary>
            <ActForm gate={gate()} action={setPotAction} submit="Save pot" tone="line" follow={false} className="grid gap-2 mt-2"><PotFields projectId={projectId} pot={p} free={read.free} hasRest={read.hasRest} /></ActForm>
            <ActForm gate={gate()} action={removePotAction} submit="Remove pot" tone="line" follow={false} confirm={`Remove ${p.name}? Its jobs are counted in no pot until you set one.`} className="mt-2"><input type="hidden" name="potId" value={p.id} /></ActForm>
          </details>}
        </li>); })}</ul>}
      {canSet && canAdd && <details className="rounded-[14px] bg-paper p-3.5 text-[13px]" open={read.pots.length === 0}><summary className="cursor-pointer font-semibold">Add a pot</summary>
        <ActForm gate={gate()} action={setPotAction} submit="Add pot" tone="line" follow={false} className="grid gap-2 mt-2"><PotFields projectId={projectId} free={read.free} hasRest={read.hasRest} /></ActForm>
      </details>}
      {isOwner && <ActForm gate={gate()} action={setManagerLimitAction} submit="Save" tone="line" follow={false} fleeting className="grid gap-1.5">
        <span className="text-[12.5px] font-semibold">Managers may set a pot, or its per-item limit, up to</span>
        <span className="flex gap-1.5 items-center"><input name="minor" inputMode="decimal" defaultValue={read.managersUpTo.minor > 0n ? toInputString(read.managersUpTo.minor) : ""} placeholder="0: managers cannot set pots" className={`${field} flex-1`} />
          <select name="currency" defaultValue={read.managersUpTo.currency} className={field}>{CURRENCIES.filter((c) => c !== "USDC").map((c) => <option key={c}>{c}</option>)}</select></span>
      </ActForm>}
      {!canSet && (() => { const g = gate(); return <WhyNot why={g.ok ? "Only an owner or a manager of the project's company sets its pots." : g.why} />; })()}
      {read.changes.length > 0 && <div className="grid gap-1.5"><span className="text-[12px] font-semibold text-ink-3">Changes</span>
        <ul className="grid gap-1">{read.changes.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
            <span>{c.says}</span><span className="text-ink-3">{c.who ?? "Pantara"} · {fmtDate(c.at, tz ?? null)}</span>
            {c.undone ? <span className="text-ink-3">Undone</span> : isOwner && (c.name === "pot.set" || c.name === "pot.removed") && <ActForm gate={gate()} action={undoPotChangeAction} submit="Undo" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="eventId" value={c.id} /></ActForm>}
          </li>))}</ul></div>}
    </div>
  );
}
