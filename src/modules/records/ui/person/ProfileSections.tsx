// The sections under a person's card (Kirill, 2026-12-03: "info displayed in consumable manners ... past track record like LinkedIn ...
// mutuals ... business synergies ... past work inside the platform"). Each is a card of its own that rises in as it comes into view: the
// track record as a timeline of where they have worked (their company now, the roles before it), the work their company confirmed on
// Pantara, what you and they could do together, and who you both know. A section read from ./sample says so with a Sample tag.
import Link from "next/link";
import { Money } from "@/ui/proto";
import { Reveal } from "@/ui/Fx";
import { initialsFor } from "../record/initials";
import { SYNERGY_TITLE } from "./synergy";
import type { PastRole, MutualPerson, Synergy, SampleJob } from "./sample";

/** Said on every section drawn from the samples, so nobody reads it as the person's own. */
export const Sample = () => <span className="pf-sample">Sample</span>;

function Block({ title, sample, aside, children }: { title: string; sample?: boolean; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Reveal as="section" className="pf-block grid gap-4 min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h2 className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">{title}</h2>
        {sample && <Sample />}
        {aside && <span className="ml-auto">{aside}</span>}
      </div>
      {children}
    </Reveal>
  );
}

/** A company's square: its initials on its colour, as LinkedIn draws a company's logo beside a role. */
const Tile = ({ name, hue }: { name: string; hue: string }) => (
  <span aria-hidden className="pf-tile" style={{ "--th": `var(--color-${hue}-room)`, "--td": `var(--color-${hue}-deep)` } as React.CSSProperties}>{initialsFor(name, name)}</span>
);

const TILE_HUES = ["d-pr", "d-ds", "d-in", "d-gr", "d-le", "d-cp"];

export function TrackRecord({ now, past }: { now: { role: string | null; company: string; href: string; since: string; hue: string; line: string | null }; past: readonly PastRole[] }) {
  return (
    <Block title="Track record">
      <ol className="pf-timeline grid">
        <li className="pf-entry" style={{ "--i": 0 } as React.CSSProperties}>
          <Tile name={now.company} hue={now.hue} />
          <div className="grid gap-0.5 min-w-0">
            <b className="text-[15px] leading-snug">{now.role ?? "Member"}</b>
            <Link href={now.href} className="text-[13.5px] font-semibold text-ink-2 hover:text-ink w-fit">{now.company}</Link>
            <span className="text-[12.5px] text-ink-3">{now.since} to now · on Pantara</span>
            {now.line && <p className="text-[13.5px] text-ink-2 pt-1 line-clamp-3">{now.line}</p>}
          </div>
        </li>
        {past.map((p, i) => (
          <li key={p.org + p.role} className="pf-entry" style={{ "--i": i + 1 } as React.CSSProperties}>
            <Tile name={p.org} hue={TILE_HUES[(i + 2) % TILE_HUES.length]!} />
            <div className="grid gap-0.5 min-w-0">
              <span className="flex items-center gap-2 flex-wrap"><b className="text-[15px] leading-snug">{p.role}</b><Sample /></span>
              <span className="text-[13.5px] font-semibold text-ink-2">{p.org}</span>
              <span className="text-[12.5px] text-ink-3">{p.from} to {p.to} · before Pantara</span>
              <p className="text-[13.5px] text-ink-2 pt-1">{p.line}</p>
            </div>
          </li>
        ))}
      </ol>
    </Block>
  );
}

export type WorkRow = { id: string; title: string; field: string | null; client: string; clientHref: string | null; minor: bigint; currency: string; when: string };

/** The work their company confirmed on Pantara, newest first: each job, who it was for, what it paid and when; none yet, the samples. */
export function PastWork({ rows, sample, total, company }: { rows: WorkRow[]; sample: readonly SampleJob[] | null; total: number; company: { name: string; href: string } }) {
  const list = sample
    ? sample.map((s) => ({ id: s.id, title: s.title, field: s.field, client: s.client, clientHref: null, amount: <b className="text-[15px] tracking-[-0.02em]">{s.amount}</b>, when: s.when }))
    : rows.map((r) => ({ id: r.id, title: r.title, field: r.field, client: r.client, clientHref: r.clientHref, amount: <Money minor={r.minor} currency={r.currency} size={15} />, when: r.when }));
  return (
    <Block title="Work on Pantara" sample={!!sample} aside={!sample && total > rows.length ? <Link href={`${company.href}#work`} className="text-[13px] font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">All {total}</Link> : null}>
      <ul className="grid gap-2.5">
        {list.map((j, i) => (
          <li key={j.id} className="pf-job" style={{ "--i": i } as React.CSSProperties}>
            <div className="grid gap-1 min-w-0">
              <b className="text-[14.5px] leading-snug [overflow-wrap:anywhere]">{j.title}</b>
              <span className="text-[12.5px] text-ink-2">{j.field ? `${j.field} · ` : ""}for {j.clientHref ? <Link href={j.clientHref} className="font-semibold text-ink hover:underline">{j.client}</Link> : <b className="font-semibold text-ink">{j.client}</b>} · {j.when}</span>
            </div>
            <div className="grid justify-items-end gap-1 shrink-0">
              {j.amount}
              <span className="pf-ticks" aria-label="Both sides ticked it done"><span aria-hidden>✓</span><span aria-hidden>✓</span></span>
            </div>
          </li>
        ))}
      </ul>
      {!sample && <p className="text-[12.5px] text-ink-3">Confirmed by {company.name} and the company it was for.</p>}
    </Block>
  );
}

const SYNERGY_ICON: Record<Synergy["kind"], string> = { need: "→", offer: "←", same: "⇄" };

/** What you and they could do together, read from the fields each of your companies works in and looks for. */
export function Synergies({ items, sample, name }: { items: Synergy[]; sample: boolean; name: string }) {
  return (
    <Block title="Business synergies" sample={sample}>
      <ul className="grid gap-2.5">
        {items.map((s, i) => (
          <li key={s.kind + s.field} className="pf-syn" data-kind={s.kind} style={{ "--i": i } as React.CSSProperties}>
            <span aria-hidden className="pf-syn-icon">{SYNERGY_ICON[s.kind]}</span>
            <div className="grid gap-0.5 min-w-0">
              <span className="text-[12px] font-semibold text-ink-3">{SYNERGY_TITLE[s.kind]}</span>
              <b className="text-[14.5px] leading-snug">{s.field}</b>
              <span className="text-[12.5px] text-ink-2">{s.line}</span>
            </div>
          </li>
        ))}
      </ul>
      {!sample && <p className="text-[12.5px] text-ink-3">From the fields your company and {name}&apos;s work in and look for.</p>}
    </Block>
  );
}

/** Who you both know: the companies both of yours worked with (Pantara's own mutuals), then people you both know, a sample until
 *  Pantara reads people as well as companies. */
export function MutualsBlock({ companies, unlisted, people }: { companies: { handle: string; name: string }[] | null; unlisted: number; people: readonly MutualPerson[] }) {
  return (
    <Block title="Mutuals">
      {companies !== null && (
        <div className="grid gap-2">
          <span className="text-[12.5px] font-semibold text-ink-3">Companies you both worked with</span>
          {companies.length === 0 && unlisted === 0 ? <p className="text-[13.5px] text-ink-2">None yet.</p> : (
            <ul className="flex flex-wrap gap-2">
              {companies.map((c) => <li key={c.handle}><Link href={`/record/${c.handle}`} className="pf-mutual"><Tile name={c.name} hue="d-in" />{c.name}</Link></li>)}
              {unlisted > 0 && <li className="pf-mutual">and {unlisted} more</li>}
            </ul>
          )}
        </div>
      )}
      <div className="grid gap-2">
        <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-3">People you both know<Sample /></span>
        <ul className="pf-faces flex">
          {people.map((p, i) => <li key={p.name} title={`${p.name}, ${p.at}`} style={{ "--i": i } as React.CSSProperties}><Tile name={p.name} hue={TILE_HUES[i % TILE_HUES.length]!} /></li>)}
        </ul>
        <p className="text-[13px] text-ink-2">{people.map((p) => p.name).join(", ")}</p>
      </div>
    </Block>
  );
}
