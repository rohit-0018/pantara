// Search hits, grouped by kind, each a compact row that is a link: a job with its field mark, state and price; a company with
// the fields its record shows you and its confirmed deliveries; a post with its field and topic; a society; one of your messages.
import { themed } from "@/ui/themed";
import Link from "next/link";
import { FieldMark, StateMark, Money, Band } from "@/ui/proto";
import { DemoMark } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import type { Hit } from "../queries";
import type { HitDetails } from "../find-queries";
import "./search.css";

function Initials({ name }: { name: string }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span aria-hidden className="grid place-items-center w-7 h-7 rounded-[8px] bg-sunk text-ink-2 font-display font-[800] text-[11px] shrink-0">{ini}</span>;
}

function Row({ href, mark, title, sub, right, rule }: { rule?: string; href: string; mark: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <li>
      <Link href={href} style={rule ? ({ "--rule": rule } as React.CSSProperties) : undefined} className="hit-row grid grid-cols-[28px_minmax(0,1fr)] sm:grid-cols-[28px_minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-center rounded-[20px] bg-surface pl-5 pr-4 py-3 hover:bg-sunk">
        <span className="row-span-2 sm:row-span-1 self-start sm:self-center">{mark}</span>
        <span className="grid gap-0.5 min-w-0"><span className="text-[15px] font-bold tracking-[-0.01em] truncate">{title}</span>{sub && <span className="text-[12.5px] text-ink-3 truncate">{sub}</span>}</span>
        {right && <span className="flex items-center gap-2 flex-wrap sm:justify-end">{right}</span>}
      </Link>
    </li>
  );
}

export type HitGroups = { companies: Hit[]; jobs: Hit[]; societies: Hit[]; posts: Hit[]; messages: Hit[] };

/** The group holding a hit the box named (a company's name or handle, a job's code) comes first, the rest in their usual order: the
 *  best match leads (25 T-21, T-23: "Kestrel" listed a job above Kestrel Audits). */
export function bestFirst<G extends { hits: Hit[] }>(groups: G[]): G[] {
  return groups.map((g, i) => ({ g, i, named: g.hits.some((h) => h.exact) })).sort((a, b) => Number(b.named) - Number(a.named) || a.i - b.i).map((x) => x.g);
}

export function Hits({ r, d }: { r: HitGroups; d: HitDetails }) {
  const all = [
    { key: "jobs", title: "Jobs", hue: "var(--color-held)", hits: r.jobs },
    { key: "companies", title: "Companies", hue: "var(--color-d-pr)", hits: r.companies },
    { key: "societies", title: "Societies", hue: "var(--color-d-fe)", hits: r.societies },
    { key: "posts", title: "The Wire", hue: "var(--color-d-sc)", hits: r.posts },
    { key: "messages", title: "Your messages", hue: "var(--color-open)", hits: r.messages },
  ];
  const groups = bestFirst(all.filter((g) => g.hits.length));
  return (
    <div className="grid gap-6">
      {groups.map((g) => (
        <Band key={g.key} title={g.title} count={g.hits.length} hue={g.hue}>
          <ul className="grid gap-2">
            {g.hits.map((h) => {
              if (h.kind === "job") {
                const j = d.jobs.get(h.id);
                return <Row key={h.id} href={h.href} rule={j?.field.hue.solid} mark={j ? <FieldMark id={j.field.id} hue={j.field.hue} size={28} /> : <Initials name={h.title} />}
                  title={<>{j && <span className="font-mono text-[12px] font-normal text-ink-3 mr-2 whitespace-nowrap">{j.code}</span>}{j ? h.title.replace(`${j.code} · `, "") : h.title}{h.demo && <DemoMark />}</>}
                  sub={j ? h.snippet.split(" · ").slice(1).join(" · ") : h.snippet}
                  right={j && <><StateMark state={j.state} size="sm" /><Money minor={j.price} currency={j.currency} size={15} /></>} />;
              }
              if (h.kind === "company") {
                const c = d.companies.get(h.id);
                return <Row key={h.id} href={h.href} rule={c?.fields[0]?.hue.solid} mark={<Initials name={h.title} />} title={<><Faced face={h.face}>{h.title}</Faced>{h.demo && <DemoMark />}</>} sub={h.snippet || undefined}
                  right={c && <>{c.fields.map((f) => <FieldMark key={f.id} id={f.id} name={f.name} hue={f.hue} size={20} />)}<span className="text-[12px] text-ink-3"><b className="text-ink">{c.delivered}</b> delivered</span></>} />;
              }
              if (h.kind === "post") {
                const p = d.posts.get(h.id);
                const topic = p?.topic && h.title.endsWith(` · #${p.topic}`) ? ` · #${p.topic}` : "";
                return <Row key={h.id} href={h.href} rule={p?.field?.hue.solid} mark={p?.field ? <FieldMark id={p.field.id} hue={p.field.hue} size={28} /> : <Initials name={h.title} />} title={<><Faced face={h.face}>{topic ? h.title.slice(0, -topic.length) : h.title}</Faced>{topic}{h.demo && <DemoMark />}</>} sub={h.snippet}
                  right={p?.field && <span className="text-[12px] font-semibold" style={{ color: themed(p.field.hue.deep) }}>{p.field.name}</span>} />;
              }
              return <Row key={h.id} href={h.href} mark={<Initials name={h.title} />} title={<><Faced face={h.face}>{h.title}</Faced>{h.demo && <DemoMark />}</>} sub={h.snippet} />;
            })}
          </ul>
        </Band>
      ))}
    </div>
  );
}
