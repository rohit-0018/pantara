// One Synergy link as a card (design/59): what it is, which way it runs, its strength, its top three reasons in plain words, who sees the
// line, and the one-tap actions (95, 94): message, introduce, invite to a job, add to a plan, useful or not. Options outside Pantara sit
// under supply and skills links. Every act keeps its own limits; a viewer who may not act reads the reason in place of the forms.
import Link from "next/link";
import { Label } from "@/ui/proto";
import { Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { inviteAction } from "@/app/_actions/jobs";
import { askIntroductionAction } from "@/app/_actions/network";
import { markLinkAction, revealLinkAction, introduceAction, addToPlanAction } from "@/app/_actions/synergy";
import { KIND_WORDS } from "../factors";
import type { LinkView, ActionTargets } from "../queries";

type Gate = { ok: true } | { ok: false; why: string };
const WAY: Record<LinkView["way"], string> = {
  you_help: "You to them", they_help: "Them to you", both: "Both ways", intro: "You could introduce them", via: "Through someone you know",
};
const select = "h-9 rounded-full bg-sunk px-3 text-[13px] max-w-full";

/** Who sees this line (95.2): a private link only you, an introduction only you, the rest you and them. */
export function seenBy(l: Pick<LinkView, "privateMine" | "kind" | "way">): string {
  if (l.privateMine) return "Only you see this until you show it";
  if (l.kind === "intro") return "Only you see this";
  if (l.kind === "money") return "Only you see this, as an accepted investor";
  return "You and them";
}

/** The strength as a short bar and a word: the number is out of 100, a mix of the reasons and what you said about links like it. */
export function Strength({ value }: { value: number }) {
  const word = value >= 70 ? "Strong" : value >= 40 ? "Good" : "Worth a look";
  return (
    <span className="inline-flex items-center gap-2 text-[12px] text-ink-2" title={`${value} out of 100, from the reasons below`}>
      <span aria-hidden className="h-1.5 w-16 rounded-full bg-sunk overflow-hidden"><span className="block h-full bg-brand" style={{ width: `${Math.max(4, Math.min(100, value))}%` }} /></span>
      {word} · {value}
    </span>
  );
}

export function LinkCard({ link: l, targets, gate, outside, compact = false }: { link: LinkView; targets?: ActionTargets; gate: Gate; outside?: { label: string; href: string }[]; compact?: boolean }) {
  const other = l.other;
  return (
    <article id={`l-${l.id}`} className="rounded-[20px] bg-surface p-5 grid gap-2.5 min-w-0 scroll-mt-20 target:ring-2 target:ring-brand">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-0.5 min-w-0">
          <Label>{KIND_WORDS[l.kind].title} · {WAY[l.way]}</Label>
          <h3 className="font-display font-[800] text-[17px] tracking-[-0.02em] leading-tight">{l.title}</h3>
        </div>
        <Strength value={l.strength} />
      </div>
      <ul className="grid gap-1 text-[13px]">{l.reasons.slice(0, 3).map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="text-ink-3">•</span><span>{r.says}</span></li>)}</ul>
      <p className="text-[12px] text-ink-3">{seenBy(l)}{l.ledTo.length ? ` · already led to ${l.ledTo.map((t) => (t === "paid_job" ? "a paid job" : t === "intro" ? "an introduction" : "a deal")).join(" and ")}` : ""}</p>
      {!compact && outside && outside.length > 0 && (l.kind === "supply" || l.kind === "skills") && (
        <p className="text-[12px] text-ink-2 flex gap-x-3 gap-y-1 flex-wrap">Outside Pantara: {outside.map((o) => <a key={o.href} className="underline" href={o.href} rel="noopener noreferrer" target="_blank">{o.label}</a>)}</p>
      )}
      <div className="flex gap-2 flex-wrap items-center text-[13px]">
        {l.way !== "intro" && <Link className="underline font-semibold" href={`/record/${other.handle}`}>Open {other.name}</Link>}
        {l.way !== "intro" && l.way !== "via" && <Link className="underline" href={`/inbox?with=${other.handle}`}>Message</Link>}
        {l.way === "intro" && l.third && <><Link className="underline" href={`/record/${other.handle}`}>{other.name}</Link><Link className="underline" href={`/record/${l.third.handle}`}>{l.third.name}</Link></>}
      </div>
      {!compact && <Actions l={l} targets={targets} gate={gate} />}
    </article>
  );
}

function Actions({ l, targets, gate }: { l: LinkView; targets?: ActionTargets; gate: Gate }) {
  const id = <input type="hidden" name="linkId" value={l.id} />;
  const company = <input type="hidden" name="companyId" value={l.other.id} />;
  const canWork = l.way === "they_help" || l.way === "both";
  return (
    <div className="grid gap-2">
      {l.privateMine && (
        <ActForm gate={gate} action={revealLinkAction} submit="Show this to them" tone="line" className="flex gap-2 flex-wrap items-center">{id}
          <span className="text-[12px] text-ink-2">It came from your private plan. Showing it tells {l.other.name} what you are looking for.</span>
        </ActForm>
      )}
      {l.way === "intro" && (
        <ActForm gate={gate} action={introduceAction} submit="Introduce them" tone="brand" className="grid gap-2">{id}
          <Field label="A line to both of them (optional)"><Textarea name="note" rows={2} maxLength={500} /></Field>
        </ActForm>
      )}
      {l.way === "via" && l.third && (
        <details className="text-[13px] [&[open]>summary]:mb-2"><summary className="cursor-pointer font-semibold w-fit">Ask {l.third.name} to introduce you</summary>
          <ActForm gate={gate} action={askIntroductionAction} submit={`Ask ${l.third.name}`} tone="line" className="grid gap-2">
            <input type="hidden" name="viaCompanyId" value={l.third.id} /><input type="hidden" name="toCompanyId" value={l.other.id} />
            <Field label={`What to say to ${l.third.name}`}><Textarea name="body" rows={2} required minLength={3} maxLength={1000} defaultValue={`Would you introduce me to ${l.other.name}? ${l.says}.`} /></Field>
          </ActForm>
        </details>
      )}
      {canWork && targets && targets.jobs.length > 0 && (
        <ActForm gate={gate} action={inviteAction} submit="Invite to the job" tone="line" className="flex gap-2 flex-wrap items-center">{company}
          <label className="sr-only" htmlFor={`job-${l.id}`}>Which job</label>
          <select id={`job-${l.id}`} name="jobId" className={select}>{targets.jobs.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title.slice(0, 50)}</option>)}</select>
        </ActForm>
      )}
      {canWork && targets && targets.rows.length > 0 && (
        <ActForm gate={gate} action={addToPlanAction} submit="Add to the plan" tone="line" className="flex gap-2 flex-wrap items-center">{company}
          <label className="sr-only" htmlFor={`row-${l.id}`}>Which piece of a plan</label>
          <select id={`row-${l.id}`} name="row" className={select}>{targets.rows.map((r) => <option key={`${r.planId}:${r.seq}`} value={`${r.planId}:${r.seq}`}>{r.title}</option>)}</select>
        </ActForm>
      )}
      <div className="flex gap-2 flex-wrap items-center">
        <span className="text-[12px] text-ink-3">{l.mark === "useful" ? "You said this was useful." : "Was this useful?"}</span>
        {l.mark !== "useful" && <ActForm gate={gate} action={markLinkAction} submit="Useful" tone="quiet" fleeting>{id}<input type="hidden" name="verdict" value="useful" /></ActForm>}
        <ActForm gate={gate} action={markLinkAction} submit="Not useful" tone="quiet" fleeting>{id}<input type="hidden" name="verdict" value="not_useful" /></ActForm>
      </div>
    </div>
  );
}
