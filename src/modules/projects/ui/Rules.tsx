// A project's Rules (Checklist items 7, 8, 10, 12): a line the owner wants kept, read on the weekly checks, and what happens when it is
// crossed: Tell me, Suggest the work (the to-do list), or Start the work within the limits. Each Rule is a switch and says what it costs in
// credits; work held back by a limit waits here with the reason, and the first time Pantara asks it offers a per-job limit. Every change is
// listed with who made it, and the owner can undo it (item 15).
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { CreditsLine, type CreditsLineProps } from "@/ui/CreditsLine";
import { fmt, toInputString, CURRENCIES } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { setRuleAction, switchRuleAction, removeRuleAction, putOffRuleWorkAction, undoRuleChangeAction, postRuleWorkAction, setPotAction } from "@/app/_actions/projects";
import { TICK_WORDS } from "@/core/tick-words";
import { ACTION_WORDS, workCost, workDraft, type RuleWatch } from "../rules";
import type { RuleView } from "../rule-queries";
import type { PotChange, PotView } from "../pot-queries";

type Gate = { ok: true } | { ok: false; why: string };
type Read = { rules: RuleView[]; changes: PotChange[]; /** a Rule's credits line, shown before the company's first Rule (Checklist 43.1) */ credits?: CreditsLineProps["line"] };
/** What the weekly checks of this project's website are: on or off, and the credits the AI answers take each week. */
export type RuleChecks = { host: string | null; ai: { on: boolean; credits: number } | null; site: { on: boolean } | null };

/** The Fold's one line. */
export function rulesLine(r: Read): string {
  if (!r.rules.length) return "No Rules yet";
  const crossed = r.rules.filter((x) => x.active && x.state === "crossed").length, waiting = r.rules.filter((x) => x.waiting).length;
  return [`${r.rules.filter((x) => x.active).length} on`, crossed && `${crossed} crossed`, waiting && `${waiting} waiting on you`].filter(Boolean).join(" · ");
}

/** What a Rule on this watch costs and whether it has anything to read (item 43.1: say roughly how many credits a switch uses). */
export function creditWords(watch: RuleWatch, c: RuleChecks): string {
  if (watch === "ai_mentions") {
    if (!c.ai) return "It reads the weekly AI answers. Set them up for this website under Monitoring first; until then it has nothing to read.";
    return c.ai.on ? `It reads the weekly AI answers, about ${c.ai.credits} credits a week from your allowance. The Rule itself costs nothing more.` : `It reads the weekly AI answers, which are off. Switch them on under Monitoring (about ${c.ai.credits} credits a week).`;
  }
  return c.site?.on ? "It reads the weekly website check, which uses no credits." : "It reads the weekly website check, which is off. Switch it on under Monitoring.";
}

const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";
const label = "text-[12.5px] font-semibold";

function RuleFields({ projectId, watch, rule, host, fields, isOwner }: { projectId: string; watch: RuleWatch; rule?: RuleView; host: string; fields: { id: string; name: string }[]; isOwner: boolean }) {
  const draft = workDraft(watch, rule?.host ?? host), w = rule?.work;
  return (
    <>
      <input type="hidden" name="projectId" value={projectId} />
      {rule && <input type="hidden" name="ruleId" value={rule.id} />}
      <input type="hidden" name="watch" value={watch} />
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1"><span className={label}>Website</span><input name="host" required defaultValue={rule?.host ?? host} placeholder="cafe.co.uk" className={field} /></label>
        <label className="grid gap-1"><span className={label}>{watch === "ai_mentions" ? "Named in at least this % of AI answers" : "At most this many problems"}</span>
          <input name="line" required type="number" min={0} max={watch === "ai_mentions" ? 100 : 1000} defaultValue={rule?.line ?? (watch === "ai_mentions" ? 60 : 0)} className={field} /></label>
        <label className="grid gap-1 sm:col-span-2"><span className={label}>When the line is crossed</span>
          <select name="action" defaultValue={rule?.action ?? "tell"} className={field}>
            {(["tell", "suggest", "start"] as const).map((a) => <option key={a} value={a} disabled={a === "start" && !isOwner}>{ACTION_WORDS[a].label}: {ACTION_WORDS[a].says}{a === "start" && !isOwner ? " (owner only)" : ""}</option>)}
          </select></label>
      </div>
      <details className="rounded-[12px] border border-line p-2.5" open={!!rule && rule.action !== "tell"}><summary className="cursor-pointer text-[12.5px] font-semibold">The work, for Suggest or Start</summary>
        <div className="grid gap-2 sm:grid-cols-2 mt-2">
          <label className="grid gap-1 sm:col-span-2"><span className={label}>Title</span><input name="title" maxLength={160} defaultValue={w ? w.title ?? "" : draft.title} className={field} /></label>
          <label className="grid gap-1 sm:col-span-2"><span className={label}>Brief</span><textarea name="brief" rows={3} maxLength={4000} defaultValue={w ? w.brief ?? "" : draft.brief} className={field} /></label>
          <label className="grid gap-1"><span className={label}>Field of work</span>
            <select name="fieldId" defaultValue={w?.fieldId ?? ""} className={field}><option value="">Pick one</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          <label className="grid gap-1"><span className={label}>Price</span>
            <span className="flex gap-1.5"><input name="price" inputMode="decimal" defaultValue={w?.priceMinor ? toInputString(w.priceMinor) : ""} placeholder="80" className={`${field} flex-1`} />
              <select name="currency" defaultValue={w?.currency ?? "GBP"} className={field}>{CURRENCIES.filter((c) => c !== "USDC").map((c) => <option key={c}>{c}</option>)}</select></span></label>
          <label className="grid gap-1"><span className={label}>Days to do it</span><input name="days" type="number" min={1} max={365} defaultValue={w?.days ?? 7} className={field} /></label>
          <label className="grid gap-1 sm:col-span-2"><span className={label}>Done means, one per line</span><textarea name="criteria" rows={3} defaultValue={w ? w.criteria.join("\n") : draft.criteria} className={field} /></label>
        </div>
        <p className="text-[12px] text-ink-3 mt-1.5">Posted on the Market at its price plus Pantara&rsquo;s fee, which counts against the project&rsquo;s pot from posting.</p>
        {isOwner && <div className="mt-2 grid gap-1">{/* a Rule set to Start posts under this tick, and each job it posts points at it (Checklist 54) */}<span className="text-[12px] text-ink-3">For Start: Pantara posts the work as written here, by itself.</span><label className="flex items-start gap-2 text-[12.5px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS}</label></div>}
      </details>
    </>
  );
}

const STATE: Record<RuleView["state"], { says: string; tone: string }> = {
  crossed: { says: "Crossed", tone: "bg-disputed-room text-disputed-deep" }, kept: { says: "Kept", tone: "bg-verified-room text-verified-deep" }, unknown: { says: "Not checked yet", tone: "bg-sunk text-ink-3" },
};

export function Rules({ projectId, read, canSet, isOwner, gate, tz, checks, fields, restPot }: {
  projectId: string; read: Read; canSet: boolean; isOwner: boolean; gate: () => Gate; tz?: Fmt; checks: RuleChecks; fields: { id: string; name: string }[]; restPot: PotView | null;
}) {
  const host = checks.host ?? "";
  return (
    <div className="grid gap-3 max-md:[&_summary]:min-h-11 max-md:[&_summary]:py-3">{/* 44 px to touch on a phone (QA 15 Dec Q15-19) */}
      <p className="text-[13px] text-ink-2 leading-[1.4]">A Rule is a line you want kept, read on the weekly checks. When it is crossed, it tells you, puts the work on your to-do list, or starts the work, only within your limits: under the pot&rsquo;s per-item limit, inside what is left in the project&rsquo;s pot, within your plan&rsquo;s open jobs, and with the work ready. Otherwise Pantara asks first. Rules about reviews come with the Google profile connection.</p>
      {read.rules.length > 0 && <ul className="grid gap-2">{read.rules.map((r) => { const st = STATE[r.active ? r.state : "unknown"]; const cost = r.work.priceMinor ? workCost(r.work.priceMinor) : null; return (
        <li key={r.id} className={`rounded-[14px] bg-paper p-3.5 grid gap-2 ${r.active ? "" : "opacity-75"}`}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[14px] font-semibold">{r.says}</span>
            <span className="text-[12.5px] text-ink-3">{ACTION_WORDS[r.action].label}{r.work.title && r.action !== "tell" ? `: ${r.work.title}` : ""}</span>
            <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${r.active ? st.tone : "bg-sunk text-ink-3"}`}>{r.active ? st.says : "Off"}</span>
          </div>
          <p className="text-[12px] text-ink-3">{r.found && r.checkedAt ? `Last check, ${fmtDate(r.checkedAt, tz ?? null)}: ${r.found}. ` : ""}{creditWords(r.watch, checks)}{r.job ? <> Last posted: <Link href={`/jobs/${r.job}`} className="underline">{r.job}</Link>.</> : null}</p>
          {r.waiting && <div className="rounded-[12px] bg-held-room p-2.5 grid gap-1.5 text-[13px]">
            <span className="font-semibold text-held-deep">Waiting on you: {r.work.title ?? "the work"}{cost ? ` · ${fmt(cost, r.work.currency)} with Pantara’s fee` : ""}</span>
            {r.heldWhy && <span className="text-[12.5px] text-ink-2">Pantara did not start it: {r.heldWhy}</span>}
            {canSet && <div className="flex flex-wrap gap-2">
              <ActForm gate={gate()} action={postRuleWorkAction} submit="Post the work" tone="line" follow={false} confirm={`Post "${r.work.title ?? "the work"}" on the Market${cost ? ` for ${fmt(cost, r.work.currency)} with Pantara's fee` : ""}?`} className="[&>div]:mt-0 grid gap-1.5"><input type="hidden" name="ruleId" value={r.id} /><label className="flex items-start gap-2 text-[12.5px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" required className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS}</label></ActForm>
              <ActForm gate={gate()} action={putOffRuleWorkAction} submit="Not now" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="ruleId" value={r.id} /></ActForm>
            </div>}
            {isOwner && r.action === "start" && restPot && restPot.askAbove === 0n && <ActForm gate={gate()} action={setPotAction} submit="Allow" tone="line" follow={false} className="grid gap-1.5 mt-1">
              {/* the first time Pantara AI asks (item 12): the pot's per-item limit, everything else kept */}
              <input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="potId" value={restPot.id} /><input type="hidden" name="planId" value="rest" />
              <input type="hidden" name="name" value={restPot.name} /><input type="hidden" name="size" value={toInputString(restPot.figures.size)} /><input type="hidden" name="currency" value={restPot.currency} />
              <input type="hidden" name="period" value={restPot.period} />{restPot.carryOver && <input type="hidden" name="carryOver" value="on" />}
              <span className="text-[12.5px] font-semibold">Let Pantara AI spend up to this per job without asking?</span>
              <span className="flex items-center gap-1.5"><span className="text-[13px]">{restPot.currency}</span><input name="askAbove" required inputMode="decimal" defaultValue={cost ? toInputString(cost) : ""} placeholder="50" className={`${field} w-28`} /><span className="text-[12px] text-ink-3">price plus Pantara&rsquo;s fee, from {restPot.name}</span></span>
            </ActForm>}
          </div>}
          {canSet && <div className="flex flex-wrap items-center gap-2">
            <ActForm gate={gate()} action={switchRuleAction} submit={r.active ? "Switch off" : "Switch on"} tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="ruleId" value={r.id} /><input type="hidden" name="on" value={r.active ? "off" : "on"} />{!r.active && r.action === "start" && isOwner && <label className="flex items-start gap-2 text-[12.5px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" required className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS}</label>}</ActForm>
            <details className="text-[13px] w-full"><summary className="cursor-pointer font-semibold text-ink-2">Change</summary>
              <ActForm gate={gate()} action={setRuleAction} submit="Save Rule" tone="line" follow={false} className="grid gap-2 mt-2"><RuleFields projectId={projectId} watch={r.watch} rule={r} host={host} fields={fields} isOwner={isOwner} /></ActForm>
              <ActForm gate={gate()} action={removeRuleAction} submit="Remove Rule" tone="line" follow={false} confirm="Remove this Rule? It is no longer read on the weekly checks." className="mt-2"><input type="hidden" name="ruleId" value={r.id} /></ActForm>
            </details>
          </div>}
        </li>); })}</ul>}
      {canSet && <div className="grid gap-2">
        {(["ai_mentions", "site_problems"] as const).map((w) => (
          <details key={w} className="rounded-[14px] bg-paper p-3.5 text-[13px]"><summary className="cursor-pointer font-semibold">{w === "ai_mentions" ? "Add a Rule: keep AI mentions above a line" : "Add a Rule: keep the website's checks passing"}</summary>
            <p className="text-[12px] text-ink-3 mt-1.5">{creditWords(w, checks)}</p>
            <CreditsLine kind="rule" line={read.credits ?? null} className="mt-1" />
            <ActForm gate={gate()} action={setRuleAction} submit="Add Rule" tone="line" follow={false} className="grid gap-2 mt-2"><RuleFields projectId={projectId} watch={w} host={host} fields={fields} isOwner={isOwner} /></ActForm>
          </details>))}
      </div>}
      {!canSet && (() => { const g = gate(); return <WhyNot why={g.ok ? "Only an owner or a manager of the project's company sets its Rules." : g.why} />; })()}
      {read.changes.length > 0 && <div className="grid gap-1.5"><span className="text-[12px] font-semibold text-ink-3">Changes</span>
        <ul className="grid gap-1">{read.changes.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
            <span>{c.says}</span><span className="text-ink-3">{c.who ?? "Pantara"} · {fmtDate(c.at, tz ?? null)}</span>
            {c.undone ? <span className="text-ink-3">Undone</span> : isOwner && c.name !== "rule.undone" && <ActForm gate={gate()} action={undoRuleChangeAction} submit="Undo" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="projectId" value={projectId} /><input type="hidden" name="eventId" value={c.id} /></ActForm>}
          </li>))}</ul></div>}
    </div>
  );
}
