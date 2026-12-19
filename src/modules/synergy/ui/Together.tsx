// "How you're connected, and how you could help each other" (93.2), on every profile, and "What you could do together" right after
// adding someone (93.1): the ties between the two companies, then the links both ways with their reasons. Re-read on every render, so it
// follows both sides as they change.
import Link from "next/link";
import type { Fmt } from "@/core/when";
import { H } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { addSomeoneAction, removeAddedAction } from "@/app/_actions/synergy";
import { fmtDate } from "@/core/when";
import { LinkCard } from "./LinkCard";
import type { Connection, LinkView, ActionTargets } from "../queries";

type Gate = { ok: true } | { ok: false; why: string };

/** The ties in plain lines: work done, vouches, recommendations, societies, who added whom, companies in common. */
export function tiesOf(c: Connection, name: string): string[] {
  const out: string[] = [];
  if (c.worked) out.push(`You have finished ${c.worked} job${c.worked === 1 ? "" : "s"} together.`);
  if (c.vouched) out.push("One of you vouched for the other's work.");
  if (c.recommended) out.push(`One of you recommends the other.`);
  if (c.societies.length) out.push(`You are both in ${c.societies.map((s) => s.name).join(", ")}.`);
  if (c.added) out.push(c.added.metAt ? `You added ${name}. You met at ${c.added.metAt}.` : `You added ${name}.`);
  if (c.theyAdded) out.push(`${name} added you.`);
  if (c.mutual) out.push(c.mutual === 1 ? "You have both worked with the same company." : `You have both worked with ${c.mutual} of the same companies.`);
  if (c.hidden) out.push(`${name} keeps its other connections private, so only what is between the two of you shows.`);
  return out;
}

export function Together({ other, person, connection, links, targets, gate, title = "How you're connected, and how you could help each other", id = "together", addedId, tz, me, compact = false }: {
  other: { id: string; name: string; handle: string }; /** the person on their company the reader is looking at, added with it */ person?: { id: string; name: string } | null; connection: Connection | null; links: LinkView[]; targets?: ActionTargets; gate: Gate;
  title?: string; id?: string; /** the reader's own entry, when it added them: it can take them off its list */ addedId?: string | null; tz?: Fmt | null; /** the reader's own handle, for its mark on each card */ me?: string | null;
  /** a narrow side column: the cards without their forms, and a way to the full view */ compact?: boolean;
}) {
  const ties = connection ? tiesOf(connection, other.name) : [];
  return (
    <section id={id} className="grid gap-3 scroll-mt-20">
      <H level={2}>{title}</H>
      {ties.length > 0 ? <ul className="flex gap-1.5 flex-wrap">{ties.map((t) => <li key={t} className="inline-flex items-center gap-2 min-h-8 px-3 py-1.5 rounded-[16px] bg-surface text-[13px] leading-snug text-ink shadow-[inset_0_0_0_1px_var(--color-line)]"><Icon name="check" size={13} className="shrink-0 text-brand-ink" />{t}</li>)}</ul>
        : <p className="text-[13.5px] text-ink-2">Nothing in common yet</p>}
      {connection && !connection.added && (
        <ActForm gate={gate} action={addSomeoneAction} submit={`Add ${person?.name ?? other.name}`} tone="line" className="flex gap-2 flex-wrap items-end">
          <input type="hidden" name="companyId" value={other.id} />{person && <input type="hidden" name="personId" value={person.id} />}
          <Field label="Where you met (private)"><Input name="metAt" maxLength={200} placeholder="A trade fair, a friend's dinner" /></Field>
        </ActForm>
      )}
      {connection?.added && addedId && (
        <p className="text-[12px] text-ink-3 flex gap-2 items-center flex-wrap">On your list since {fmtDate(connection.added.at, tz ?? null)}.
          <ActForm gate={gate} action={removeAddedAction} submit="Take them off your list" tone="quiet" confirm={`${other.name} stays on Pantara; only your note and their place on your list go.`}><input type="hidden" name="id" value={addedId} /></ActForm>
        </p>
      )}
      {links.length > 0 ? (
        <div className={compact ? "grid gap-3" : "grid gap-3 md:grid-cols-2 items-start"}>{(compact ? links.slice(0, 3) : links).map((l, i) => <LinkCard key={l.id} link={l} targets={targets} gate={gate} compact={compact} me={me} at={i} />)}</div>
      ) : <p className="text-[13.5px] text-ink-2">No links between you yet. <Link className="underline" href="/network/links">See all your links</Link></p>}
      {compact && <Link className="underline text-[13px] font-semibold w-fit" href={`/network/links?with=${other.handle}#together`}>Everything you could do together</Link>}
    </section>
  );
}
