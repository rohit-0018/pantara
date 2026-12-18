// Every claim shows how it's known (Checklist 84, 85; design/56): each line with its strongest mark, in its colour (Said by them in grey,
// never scored), and who or what gave it; the people who confirmed it, each named with how they know it; a contact's word with no
// checkable link under it, which changes no mark. The forms here are the doors on a line: confirm it, report it; on your own, ask, prove,
// remove.
import Link from "next/link";
import type { ReactNode } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { MARK_WORDS, CLAIM_KINDS, CLAIM_KIND_WORDS, type Mark } from "@/core/claims";
import type { ClaimView, Voice } from "../queries";
import { confirmClaimAction, reportClaimAction, askVouchAction, proveClaimAction, removeClaimAction, addClaimAction, recommendAction, answerAskAction } from "@/app/_actions/vouches";

type Gate = { ok: true } | { ok: false; why: string };

const TONE: Record<Mark, { bg: string; fg: string }> = {
  said: { bg: "var(--color-mute-room)", fg: "var(--color-mute-deep)" },
  people: { bg: "var(--color-d-pr-room)", fg: "var(--color-d-pr-deep)" },
  proven: { bg: "var(--color-verified-room)", fg: "var(--color-verified-deep)" },
  official: { bg: "var(--color-d-cp-room)", fg: "var(--color-gold-deep)" },
};

/** The mark as a chip: grey for "Said by them", a colour for each way of knowing. */
export function ClaimMark({ mark, title }: { mark: Mark; title?: string }) {
  const t = TONE[mark];
  return <span title={title} data-mark={mark} className="inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[11.5px] font-semibold whitespace-nowrap" style={{ background: t.bg, color: t.fg }}>{mark !== "said" && <span aria-hidden>✓</span>}{MARK_WORDS[mark]}</span>;
}

const years = (c: Pick<ClaimView, "fromYear" | "toYear">) => (c.fromYear || c.toYear ? `${c.fromYear ?? "?"}${c.toYear === c.fromYear ? "" : `–${c.toYear ?? "now"}`}` : null);

function Who({ v }: { v: Voice }) {
  return <><Link href={`/record/${v.handle}`} className="font-semibold text-ink hover:underline">{v.name}</Link>{v.name !== v.companyName && <span className="text-ink-2">, {v.companyName}</span>}</>;
}

/** One claim as a row: the line in grey while only said, its years and company, its mark and who gave it, and who stands behind it. */
export function ClaimRow({ c, actions }: { c: ClaimView; actions?: ReactNode }) {
  const when = years(c);
  return (
    <li id={`claim-${c.id}`} className="grid gap-1.5 py-3 first:pt-0 last:pb-0 min-w-0 scroll-mt-28">
      <div className="flex items-start gap-2 flex-wrap justify-between min-w-0">
        <span className={`text-[14.5px] leading-snug [overflow-wrap:anywhere] ${c.mark === "said" ? "text-ink-2" : "text-ink font-semibold"}`}>{c.line}</span>
        <ClaimMark mark={c.mark} title={c.by ? `${MARK_WORDS[c.mark]}: ${c.by}` : undefined} />
      </div>
      {(when || c.orgName) && <span className="text-[12.5px] text-ink-3">{c.orgName && (c.orgHandle ? <Link className="underline" href={`/record/${c.orgHandle}`}>{c.orgName}</Link> : c.orgName)}{c.orgName && when ? " · " : ""}{when}</span>}
      <span className="text-[12.5px] text-ink-2">
        {c.mark === "said" ? (c.by ? `Said by them, ${c.by}. Not scored.` : "Said by them. Not scored.") : <>By {c.by}{c.official?.at || c.receipt ? "" : "."}</>}
        {c.receipt && c.mark === "proven" && <> · <Link className="underline" href={`/jobs/${c.receipt.code}`}>open the job</Link></>}
        {c.registerOnly && c.mark !== "official" && " Only the register can mark this one."}
      </span>
      {c.confirmations.length > 0 && (
        <ul className="grid gap-1 text-[12.5px] text-ink-2 pl-3 border-l-2 border-line">
          {c.confirmations.map((v) => <li key={v.id}><Who v={v} /> confirms it: “{v.howKnown}” · {v.linkWords}</li>)}
        </ul>
      )}
      {c.contacts.length > 0 && (
        <ul className="grid gap-1 text-[12.5px] text-ink-3 pl-3 border-l-2 border-dashed border-line">
          {c.contacts.map((v) => <li key={v.id}>A contact says: <Who v={v} />, “{v.howKnown}”. {c.registerOnly ? "A vouch can't stand in for the register." : "No checkable link yet, so the mark stays."}</li>)}
        </ul>
      )}
      {actions && <div className="flex gap-2 flex-wrap items-start pt-0.5">{actions}</div>}
    </li>
  );
}

/** A list of claims under a heading, with the doors each reader gets on each line. */
export function ClaimList({ claims, empty, actions }: { claims: ClaimView[]; empty?: ReactNode; actions?: (c: ClaimView) => ReactNode }) {
  if (!claims.length) return empty ? <>{empty}</> : null;
  return <ul className="grid divide-y divide-line-2">{claims.map((c) => <ClaimRow key={c.id} c={c} actions={actions?.(c)} />)}</ul>;
}

const D = "group relative [&_summary]:list-none [&_summary::-webkit-details-marker]:hidden";
const S = "cursor-pointer inline-flex items-center h-8 px-3 rounded-full text-[12.5px] font-semibold text-ink outline outline-1 -outline-offset-1 outline-line hover:bg-[color:var(--tint-brand)]";

/** Another member's door on a line: confirm it, with how you know it, and your name on it. */
export function ConfirmClaim({ c, gate }: { c: ClaimView; gate?: Gate }) {
  if (c.registerOnly || c.confirmations.some((v) => v.mine) || c.contacts.some((v) => v.mine)) return null;
  return (
    <details className={D}><summary className={S}>Confirm this</summary>
      <ActForm gate={gate} action={confirmClaimAction} submit="Confirm it, with my name" tone="line" follow={false} className="grid gap-2 pt-2 w-[min(420px,80vw)]">
        <input type="hidden" name="claimId" value={c.id} />
        <Field label="How do you know it?" hint="Your name and how you know show on the line. If it is proven false, you lose what it gave and can't vouch for a year."><Input name="howKnown" minLength={3} maxLength={300} required placeholder="I was their manager at Acme" /></Field>
      </ActForm>
    </details>
  );
}

export function ReportClaim({ c, gate }: { c: ClaimView; gate?: Gate }) {
  return (
    <details className={D}><summary className={`${S} text-ink-2`}>Report it</summary>
      <ActForm gate={gate} action={reportClaimAction} submit="Report it as false" tone="line" follow={false} className="grid gap-2 pt-2 w-[min(420px,80vw)]">
        <input type="hidden" name="claimId" value={c.id} />
        <Field label="What is false?"><Input name="reason" minLength={10} maxLength={2000} required /></Field>
      </ActForm>
    </details>
  );
}

/** Your own line: ask a named person to confirm it, point it at a job, or take it off. */
export function OwnClaimDoors({ c, suggestions = [], receipts = [], gate }: { c: ClaimView; suggestions?: { personId: string; name: string; companyName: string }[]; receipts?: { id: string; code: string; title: string }[]; gate?: Gate }) {
  return (<>
    {!c.registerOnly && suggestions.length > 0 && (
      <details className={D}><summary className={S}>Ask someone to confirm it</summary>
        <ActForm gate={gate} action={askVouchAction} submit="Send the ask" tone="line" follow={false} className="grid gap-2 pt-2 w-[min(420px,80vw)]">
          <input type="hidden" name="claimId" value={c.id} />
          <Field label="Who"><Select name="toPersonId" required>{suggestions.map((s) => <option key={s.personId} value={s.personId}>{s.name}{s.name !== s.companyName ? `, ${s.companyName}` : ""}</option>)}</Select></Field>
          <Field label="A note, if you like"><Input name="note" maxLength={300} /></Field>
        </ActForm>
      </details>
    )}
    {!c.registerOnly && c.mark !== "proven" && c.mark !== "official" && receipts.length > 0 && (
      <details className={D}><summary className={S}>Prove it with a job</summary>
        <ActForm gate={gate} action={proveClaimAction} submit="Point it at this job" tone="line" follow={false} className="grid gap-2 pt-2 w-[min(420px,80vw)]">
          <input type="hidden" name="claimId" value={c.id} />
          <Field label="A job both sides confirmed"><Select name="jobId" required>{receipts.map((r) => <option key={r.id} value={r.id}>{r.code} · {r.title.slice(0, 60)}</option>)}</Select></Field>
        </ActForm>
      </details>
    )}
    <ActForm gate={gate} action={removeClaimAction} submit="Remove" tone="quiet" follow={false} confirm="Take this line off? Anyone who confirmed it keeps nothing for it." className="[&>div]:mt-0"><input type="hidden" name="claimId" value={c.id} /></ActForm>
  </>);
}

/** Add a line. Everything added arrives "Said by them" (grey, not scored) until something checks it. */
export function AddClaim({ on = "me", gate, kinds = CLAIM_KINDS }: { on?: "me" | "company"; gate?: Gate; kinds?: readonly (typeof CLAIM_KINDS)[number][] }) {
  const y = new Date().getFullYear();
  const yearOpts = [<option key="" value="">—</option>, ...Array.from({ length: 60 }, (_, i) => y - i).map((v) => <option key={v} value={v}>{v}</option>)];
  return (
    <ActForm gate={gate} action={addClaimAction} submit="Add the line" tone="brand" className="grid gap-3">
      <input type="hidden" name="on" value={on} />
      <div className="grid sm:grid-cols-[180px_minmax(0,1fr)] gap-3">
        <Field label="What it is"><Select name="kind" defaultValue="role">{kinds.map((k) => <option key={k} value={k}>{CLAIM_KIND_WORDS[k]}</option>)}</Select></Field>
        <Field label="The line" hint="As it should read on your card, e.g. “Head of sales at Acme”."><Input name="line" minLength={3} maxLength={200} required /></Field>
      </div>
      <div className="grid sm:grid-cols-4 gap-3">
        <Field label="Company it is about"><Input name="orgName" maxLength={120} placeholder="Acme" /></Field>
        <Field label="Its web address" hint="With a work email there, a role held now is checked officially."><Input name="orgDomain" maxLength={120} placeholder="acme.com" /></Field>
        <Field label="From"><Select name="fromYear">{yearOpts}</Select></Field>
        <Field label="To" hint="Empty if still true."><Select name="toYear">{yearOpts}</Select></Field>
      </div>
      {on === "me" && <Field label="Which card"><Select name="card" defaultValue="work"><option value="work">Work card</option><option value="social">Social card</option></Select></Field>}
    </ActForm>
  );
}

/** Pure: the fields a recommendation offers, the company's own first (what it works in, in the record's order) and the rest after, so
 *  the first one picked is one they do; an audit firm was recommended for Business plans, the catalogue's first (live check 2026-12-18). */
export function recommendFields(fields: { id: string; name: string }[], theirs: string[] = []): { own: { id: string; name: string }[]; rest: { id: string; name: string }[] } {
  const by = new Map(fields.map((f) => [f.id, f]));
  const own = [...new Set(theirs)].flatMap((id) => by.get(id) ?? []);
  const mine = new Set(own.map((f) => f.id));
  return { own, rest: fields.filter((f) => !mine.has(f.id)) };
}

/** Praise in a field (item 86): from someone with a confirmed link only; at most 3 live a field on a record; adds no points. */
export function Recommend({ toCompanyId, toPersonId, name, fields, theirs, gate }: { toCompanyId: string; toPersonId?: string | null; name: string; fields: { id: string; name: string }[]; /** the fields they work in, first */ theirs?: string[]; gate?: Gate }) {
  const { own, rest } = recommendFields(fields, theirs);
  return (
    <ActForm gate={gate} action={recommendAction} submit={`Recommend ${name}`} tone="line" follow={false} className="grid gap-2">
      <input type="hidden" name="toCompanyId" value={toCompanyId} />{toPersonId && <input type="hidden" name="toPersonId" value={toPersonId} />}
      <Field label="In which field"><Select name="fieldId">{own.length ? <>
        <optgroup label="What they do">{own.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>
        <optgroup label="Other fields">{rest.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>
      </> : rest.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
      <Field label="What makes them good" hint="Your name shows with it. It shows on their card and counts in Synergy; it adds no points."><Textarea name="body" minLength={10} maxLength={600} required rows={3} /></Field>
    </ActForm>
  );
}

/** An ask waiting on you, filled in: confirm it with how you know, correct it, or decline (privately). */
export function AnswerAsk({ askId, line }: { askId: string; line: string }) {
  return (
    <div className="grid gap-2">
      <ActForm action={answerAskAction} submit="Confirm it" tone="brand" follow={false} className="grid gap-2">
        <input type="hidden" name="askId" value={askId} /><input type="hidden" name="answer" value="confirm" />
        <Field label="How do you know it?"><Input name="howKnown" minLength={3} maxLength={300} required placeholder="I was their manager there" /></Field>
      </ActForm>
      <details className={D}><summary className={S}>Correct it</summary>
        <ActForm action={answerAskAction} submit="Send the corrected line" tone="line" follow={false} className="grid gap-2 pt-2">
          <input type="hidden" name="askId" value={askId} /><input type="hidden" name="answer" value="correct" />
          <Field label="The line as you would confirm it"><Input name="correction" defaultValue={line} minLength={3} maxLength={200} required /></Field>
          <Field label="How do you know it?"><Input name="howKnown" minLength={3} maxLength={300} required /></Field>
        </ActForm>
      </details>
      <ActForm action={answerAskAction} submit="Decline" tone="quiet" follow={false} className="[&>div]:mt-0" confirm="Decline it? They are not told; it reads as waiting to them.">
        <input type="hidden" name="askId" value={askId} /><input type="hidden" name="answer" value="decline" />
      </ActForm>
    </div>
  );
}

/** On another person's profile: ask them to confirm one of your own lines (item 87). The ask arrives filled in. */
export function AskPerson({ toPersonId, name, claims, gate }: { toPersonId: string; name: string; claims: { id: string; line: string }[]; gate?: Gate }) {
  if (!claims.length) return null;
  return (
    <ActForm gate={gate} action={askVouchAction} submit={`Ask ${name}`} tone="line" follow={false} className="grid gap-2">
      <input type="hidden" name="toPersonId" value={toPersonId} />
      <Field label={`Ask ${name} to confirm one of your lines`}><Select name="claimId" required>{claims.map((c) => <option key={c.id} value={c.id}>{c.line.slice(0, 80)}</option>)}</Select></Field>
      <Field label="A note, if you like"><Input name="note" maxLength={300} /></Field>
    </ActForm>
  );
}
