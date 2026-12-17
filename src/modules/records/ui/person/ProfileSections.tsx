// The sections under a person's card (Kirill, 2026-12-03: "info displayed in consumable manners ... past track record like LinkedIn ...
// mutuals ... business synergies ... past work inside the platform"; 2026-12-08: "finish up the profile front end"). Each is a ringed card
// of its own that rises in as it comes into view, with a heading and a count: about them, the work their company confirmed on Pantara with
// its fields as a bar that draws in, the track record as a timeline, the fields and skills, the companies worked with, the vouches, what
// you and they could do together, and who you both know. A section read from ./sample says so with a Sample chip.
import Link from "next/link";
import { Money } from "@/ui/proto";
import { Reveal } from "@/ui/Fx";
import { Faced } from "@/ui/FaceName";
import { initialsFor } from "../record/initials";
import { SYNERGY_TITLE } from "./synergy";
import type { Client, FieldShare } from "./work";
import type { PastRole, MutualPerson, Synergy, SampleJob } from "./sample";

/** Said on every section drawn from the samples, so nobody reads it as the person's own. */
export const Sample = () => <span className="pf-sample">Sample</span>;

function Block({ title, count, sample, aside, children, id }: { title: string; count?: number; sample?: boolean; aside?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <Reveal as="section" className="pf-block grid gap-4 min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap" id={id}>
        <h2 className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">{title}{count !== undefined && <span className="pf-count">{count}</span>}</h2>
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

/** Their biography, as they wrote it in Settings. */
export function About({ bio }: { bio: string }) {
  return (
    <Block title="About">
      <p className="text-[15px] leading-[1.65] text-ink-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{bio}</p>
    </Block>
  );
}

/** A line of their track record they wrote or imported, with how it is known (Checklist 84): its mark and who gave it, drawn by the page. */
export type TrackLine = { id: string; line: string; org: string | null; years: string | null; said: boolean; mark: React.ReactNode; by: string | null; doors?: React.ReactNode };

export function TrackRecord({ now, past, lines = [] }: { now: { role: string | null; company: string; href: string; since: string; hue: string; line: string | null }; past: readonly PastRole[]; lines?: TrackLine[] }) {
  return (
    <Block title="Track record" count={(lines.length ? lines.length : past.length) + 1} sample={!lines.length && past.length > 0}>
      <ol className="pf-timeline grid">
        <li className="pf-entry" style={{ "--i": 0 } as React.CSSProperties}>
          <Tile name={now.company} hue={now.hue} />
          <div className="grid gap-0.5 min-w-0">
            <span className="flex items-center gap-2 flex-wrap"><b className="text-[15px] leading-snug">{now.role ?? "Member"}</b><span className="pf-now">Now</span></span>
            <Link href={now.href} className="text-[13.5px] font-semibold text-ink-2 hover:text-ink w-fit">{now.company}</Link>
            <span className="text-[12.5px] text-ink-3">Since {now.since}</span>
            {now.line && <p className="text-[13.5px] text-ink-2 pt-1 line-clamp-3">{now.line}</p>}
          </div>
        </li>
        {lines.map((l, i) => (
          <li key={l.id} id={`claim-${l.id}`} className="pf-entry scroll-mt-28" style={{ "--i": i + 1 } as React.CSSProperties}>
            <Tile name={l.org ?? l.line} hue={TILE_HUES[(i + 2) % TILE_HUES.length]!} />
            <div className="grid gap-0.5 min-w-0">
              <span className="flex items-center gap-2 flex-wrap"><b className={`text-[15px] leading-snug ${l.said ? "text-ink-2 font-semibold" : ""}`}>{l.line}</b>{l.mark}</span>
              {l.org && <span className="text-[13.5px] font-semibold text-ink-2">{l.org}</span>}
              {l.years && <span className="text-[12.5px] text-ink-3">{l.years}</span>}
              {l.by && <span className="text-[12.5px] text-ink-2">By {l.by}</span>}
              {l.doors && <div className="flex gap-2 flex-wrap pt-1">{l.doors}</div>}
            </div>
          </li>
        ))}
        {!lines.length && past.map((p, i) => (
          // PLACEHOLDER (backend): roles before Pantara are not stored; these rows come from ./sample
          <li key={p.org + p.role} className="pf-entry" style={{ "--i": i + 1 } as React.CSSProperties}>
            <Tile name={p.org} hue={TILE_HUES[(i + 2) % TILE_HUES.length]!} />
            <div className="grid gap-0.5 min-w-0">
              <span className="flex items-center gap-2 flex-wrap"><b className="text-[15px] leading-snug">{p.role}</b><Sample /></span>
              <span className="text-[13.5px] font-semibold text-ink-2">{p.org}</span>
              <span className="text-[12.5px] text-ink-3">{p.from} to {p.to}</span>
              <p className="text-[13.5px] text-ink-2 pt-1">{p.line}</p>
            </div>
          </li>
        ))}
      </ol>
    </Block>
  );
}

export type WorkRow = { id: string; title: string; field: string | null; room: string | null; deep: string | null; client: string; clientHref: string | null; minor: bigint; currency: string; when: string };

/** The work split by field: one bar that draws in, each field its own colour, and the fields under it as chips with their count. */
function FieldBar({ mix }: { mix: FieldShare[] }) {
  return (
    <div className="grid gap-2.5">
      <div className="pf-bar" role="img" aria-label={mix.map((f) => `${f.name}: ${f.jobs}`).join(", ")}>
        {mix.map((f, i) => <span key={f.name} style={{ flexGrow: f.share, background: f.deep, "--i": i } as React.CSSProperties} />)}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {mix.map((f) => <li key={f.name} className="pf-chip" style={{ background: f.room, color: f.deep }}>{f.name}<b className="tabular-nums">{f.jobs}</b></li>)}
      </ul>
    </div>
  );
}

/** The work their company confirmed on Pantara, newest first: each job as a card with its field's colour, who it was for, what it paid and
 *  when, ticked by both sides; none yet, the samples. */
export function PastWork({ rows, mix, sample, total, company }: { rows: WorkRow[]; mix: FieldShare[]; sample: readonly SampleJob[] | null; total: number; company: { name: string; href: string } }) {
  const list = sample
    ? sample.map((s, i) => ({ id: s.id, title: s.title, field: s.field, room: `var(--color-${TILE_HUES[i % TILE_HUES.length]}-room)`, deep: `var(--color-${TILE_HUES[i % TILE_HUES.length]}-deep)`, client: s.client, clientHref: null, amount: <b className="text-[15px] tracking-[-0.02em]">{s.amount}</b>, when: s.when }))
    : rows.map((r) => ({ id: r.id, title: r.title, field: r.field, room: r.room, deep: r.deep, client: r.client, clientHref: r.clientHref, amount: <Money minor={r.minor} currency={r.currency} size={15} />, when: r.when }));
  const shownMix = sample ? list.map((j) => ({ name: j.field!, room: j.room!, deep: j.deep!, jobs: 1, share: 1 / list.length })) : mix;
  return (
    <Block title="Work on Pantara" count={sample ? undefined : total} sample={!!sample} aside={!sample && total > rows.length ? <Link href={`${company.href}#work`} className="text-[13px] font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">All {total}</Link> : null}>
      {shownMix.length > 0 && <FieldBar mix={shownMix} />}
      <ul className="grid gap-2.5">
        {list.map((j, i) => (
          <li key={j.id} className="pf-job" style={{ "--i": i, "--jr": j.room ?? "var(--color-sunk)", "--jd": j.deep ?? "var(--color-ink-2)" } as React.CSSProperties}>
            <span aria-hidden className="pf-job-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5L20 6.5" /></svg></span>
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
    </Block>
  );
}

/** The fields their company works in and looks for (the record's own), and their own skills, a sample until Pantara stores them. */
export function Skills({ fields, skills }: { fields: { id: string; name: string; hue_room: string; hue_deep: string; kind: string }[]; skills: readonly string[] }) {
  const worked = fields.filter((f) => f.kind === "worked"), wanted = fields.filter((f) => f.kind === "wanted");
  const row = (label: string, fs: typeof fields) => fs.length > 0 && (
    <div className="grid gap-2">
      <span className="text-[12.5px] font-semibold text-ink-3">{label}</span>
      <ul className="flex flex-wrap gap-1.5">{fs.map((f) => <li key={f.id} className="pf-chip" style={{ background: f.hue_room, color: f.hue_deep }}>{f.name}</li>)}</ul>
    </div>
  );
  return (
    <Block title="Fields and skills">
      {row("Works in", worked)}
      {row("Looking for", wanted)}
      {/* PLACEHOLDER (backend): a person's own skills are not stored; ./sample SAMPLE_SKILLS */}
      <div className="grid gap-2">
        <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-3">Skills<Sample /></span>
        <ul className="flex flex-wrap gap-1.5">{skills.map((s) => <li key={s} className="pf-chip pf-chip-line">{s}</li>)}</ul>
      </div>
    </Block>
  );
}

/** The companies their company did confirmed work for, most jobs first. */
export function WorkedWith({ clients }: { clients: Client[] }) {
  return (
    <Block title="Worked with" count={clients.length}>
      {clients.length === 0 ? <p className="text-[13.5px] font-semibold text-ink-3">No clients yet</p> : (
        <ul className="grid -mx-2">
          {clients.slice(0, 6).map((c, i) => (
            <li key={c.handle}>
              <Link href={`/record/${c.handle}`} className="flex items-center gap-3 rounded-[14px] px-2 py-2 hover:bg-sunk min-w-0">
                <Tile name={c.name} hue={TILE_HUES[i % TILE_HUES.length]!} />
                <span className="text-[14px] font-semibold text-ink truncate min-w-0"><Faced face={c.face}>{c.name}</Faced></span>
                <span className="ml-auto shrink-0 text-[12.5px] font-semibold text-ink-2 tabular-nums">{c.jobs} {c.jobs === 1 ? "job" : "jobs"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

type Vouch = { id: string; year: number | null; from_name: string; from_handle: string; from_face: string | null; field_name: string; body?: string | null; from_person?: string | null };

/** Recommendations (Checklist 86): praise in a field from someone with a confirmed link, each named, newest first; at most 3 live a field.
 *  They show here and count in Synergy; they add no points. */
export function Vouches({ vouches, children }: { vouches: Vouch[]; children?: React.ReactNode }) {
  return (
    <Block title="Recommendations" count={vouches.length}>
      {vouches.length === 0 ? <p className="text-[13.5px] font-semibold text-ink-3">No recommendations yet</p> : (
        <ul className="grid gap-2">
          {vouches.slice(0, 5).map((v, i) => (
            <li key={v.id} className="pf-vouch" style={{ "--i": i } as React.CSSProperties}>
              <span aria-hidden className="pf-vouch-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8L3.5 9.2l5.9-.9z" /></svg></span>
              <div className="grid gap-0.5 min-w-0">
                <Link href={`/record/${v.from_handle}`} className="text-[14px] font-semibold text-ink hover:underline truncate"><Faced face={v.from_face}>{v.from_person ? `${v.from_person}, ${v.from_name}` : v.from_name}</Faced></Link>
                <span className="text-[12.5px] text-ink-2">{v.field_name}{v.year ? ` · ${v.year}` : ""}</span>
                {v.body && <p className="text-[13px] text-ink-2 [overflow-wrap:anywhere]">“{v.body}”</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {children}
    </Block>
  );
}

const SYNERGY_ICON: Record<Synergy["kind"], string> = { need: "→", offer: "←", same: "⇄" };

/** What you and they could do together, read from the fields each of your companies works in and looks for. */
export function Synergies({ items, sample }: { items: Synergy[]; sample: boolean }) {
  return (
    <Block title="Synergies" count={items.length} sample={sample}>
      <ul className="grid gap-2.5">
        {items.map((s, i) => (
          <li key={s.kind + s.field} className="pf-syn" data-kind={s.kind} style={{ "--i": i } as React.CSSProperties}>
            <span aria-hidden className="pf-syn-icon">{SYNERGY_ICON[s.kind]}</span>
            <div className="grid gap-0.5 min-w-0">
              <span className="text-[12px] font-semibold text-ink-3">{SYNERGY_TITLE[s.kind]}</span>
              <b className="text-[14.5px] leading-snug">{s.field}</b>
            </div>
          </li>
        ))}
      </ul>
    </Block>
  );
}

/** Who you both know: the companies both of yours worked with (Pantara's own mutuals), then people you both know, a sample until
 *  Pantara reads people as well as companies. */
export function MutualsBlock({ companies, unlisted, people }: { companies: { handle: string; name: string }[]; unlisted: number; people: readonly MutualPerson[] }) {
  return (
    <Block title="Mutuals" count={companies.length + unlisted}>
      <div className="grid gap-2">
        <span className="text-[12.5px] font-semibold text-ink-3">Companies</span>
        {companies.length === 0 && unlisted === 0 ? <p className="text-[13.5px] font-semibold text-ink-3">None yet</p> : (
          <ul className="flex flex-wrap gap-2">
            {companies.map((c) => <li key={c.handle}><Link href={`/record/${c.handle}`} className="pf-mutual"><Tile name={c.name} hue="d-in" />{c.name}</Link></li>)}
            {unlisted > 0 && <li className="pf-mutual pl-3">and {unlisted} more</li>}
          </ul>
        )}
      </div>
      {/* PLACEHOLDER (backend): people you both know (person to person mutuals) are not read; ./sample SAMPLE_PEOPLE */}
      <div className="grid gap-2">
        <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-3">People<Sample /></span>
        <div className="flex items-center gap-3 min-w-0">
          <ul className="pf-faces flex shrink-0">
            {people.map((p, i) => <li key={p.name} title={`${p.name}, ${p.at}`} style={{ "--i": i } as React.CSSProperties}><Tile name={p.name} hue={TILE_HUES[i % TILE_HUES.length]!} /></li>)}
          </ul>
          <p className="text-[13px] text-ink-2 min-w-0">{people.map((p) => p.name).join(", ")}</p>
        </div>
      </div>
    </Block>
  );
}
