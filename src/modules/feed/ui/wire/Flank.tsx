// The Wire's right flank, drawn in the Market's side-column grammar (jobs/ui/market/MarketAside) so the two pages read as one family:
// cards on the surface with a heading in the display face, rows that warm toward the brand under the pointer, a figure as a glance tile,
// a colour bar before a named row. What it lists is the Wire's own: what is moving in the market (jobs settled lately; the jobs named most
// on the Wire over three windows), the companies worth following from your fields, what happened to your own posts, and the topics
// people post under, each one followable.
import Link from "next/link";
import { Approx } from "@/ui/Approx";
import type { Actor } from "@/core/session";
import { Money, FieldMark, StateMark, compact } from "@/ui/proto";
import { Faced } from "@/ui/FaceName";
import type { WireFlankData } from "../../wire-queries";
import { Windows } from "./Windows";
import { Monogram } from "./Monogram";
import { FollowToggle } from "./FollowToggle";
import { ago, WIRE_HUE } from "./WirePost";
import { BadgePills, hasBadges } from "./Badges";
import type { Author } from "./AuthorPeek";
import { DemoMark } from "@/ui/prim";

const money = (minor: string, currency: string) => { const m = compact(minor, currency); return `${m.negative ? "−" : ""}${m.symbol}${m.figure}${m.unit}`; };

type Gate = { ok: true } | { ok: false; why: string };

// the Market's side cards, rows and line rows, as MarketAside and FieldBar draw them
const CARD = "mk-lift rounded-[24px] bg-surface p-5 grid gap-3.5 min-w-0";
const HEAD = "font-display font-[800] text-[18px] leading-[1.15] tracking-[-0.03em]";
const ROW = "flex items-center gap-3 rounded-[14px] p-1.5 -mx-1.5 transition-colors hover:bg-[color:var(--tint-brand)]";
const LINE = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[12px] px-2 min-h-9 py-1.5 text-[13px] transition-colors hover:bg-[color:var(--tint-brand)]";
const BAR = "inline-block w-[3px] h-[11px] rounded-[2px] shrink-0";
const NONE = "text-[13px] text-ink-3 leading-[1.5]";

export function Card({ title, sub, more, children }: { title: string; sub?: string; /** a link set right of the heading, as the Market's "All" */ more?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={CARD} aria-label={title}>
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5 min-w-0"><h2 className={HEAD}>{title}</h2>{sub && <p className="text-[12.5px] text-ink-3">{sub}</p>}</div>
        {more}
      </div>
      {children}
    </section>
  );
}

export type WireNotice = { id: string; title: string; href: string; read_at: Date | null; created_at: Date };

export function Flank({ f, actor, gate, fields, notices, served }: { f: WireFlankData; actor: Actor | null; gate: () => Gate; fields: { id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string }[];
  /** what happened to your posts and jobs on the Wire, newest first; null when you act as no company */ notices: WireNotice[] | null; served: number }) {
  const lead = f.settled[0];
  return (
    <section className="grid gap-4 content-start min-w-0" aria-label="Around the Wire">
      <Card title="What is moving in the market">
        {lead ? (
          <>
            {/* the latest settled job as the Market's glance tile: what it settled at, then what it was */}
            <Link href={`/jobs/${lead.code}`} className="rounded-[18px] bg-sunk p-4 grid gap-1.5 transition-colors hover:bg-[color:var(--tint-brand)]">
              <span className="text-[12px] font-semibold text-ink-3">{lead.state === "paid" ? "Settled" : "Ticked by both"}</span>
              <span className="font-display font-[800] text-[28px] leading-none tracking-[-0.03em] text-ink whitespace-nowrap">{money(lead.price, lead.currency)}<Approx minor={lead.price} currency={lead.currency} style={{ fontSize: 12, fontWeight: 600, letterSpacing: 0, color: "var(--color-ink-3)" }} /></span>
              <span className="text-[13.5px] font-semibold leading-[1.3] line-clamp-2">{lead.title}</span>
            </Link>
            {f.settled.length > 1 && (
              <ul className="grid gap-0.5 -mx-2" aria-label="Settled before it">
                {f.settled.slice(1).map((s) => (
                  <li key={s.code}>
                    <Link href={`/jobs/${s.code}`} className={LINE}>
                      <span aria-hidden className={BAR} style={{ background: s.hue_deep }} />
                      <span className="font-semibold truncate">{s.title}</span>
                      <span className="grid justify-items-end leading-tight"><span className="font-semibold text-ink-2 whitespace-nowrap tabular-nums">{money(s.price, s.currency)}</span><Approx minor={s.price} currency={s.currency} style={{ fontSize: 11, color: "var(--color-ink-3)" }} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[12px] text-ink-3 leading-[1.45]">From the record: jobs both sides ticked in the last 30 days that you may see.</p>
          </>
        ) : <p className={NONE}>Nothing you may see settled in the last 30 days. A quiet month is a fact about the market, not a gap.</p>}
      </Card>

      <Card title="Named most on the Wire" sub="The jobs posts point at">
        <Windows initial={f.windows.find((w) => w.id === "7d" && w.rows.length) ? "7d" : "30d"} panels={f.windows.map((w) => ({
          id: w.id, label: w.label,
          body: w.rows.length === 0 ? <p className={NONE}>No post named a job in the last {w.label}.</p> : (
            <div className="grid gap-2">
              {w.thin && <p className="text-[12px] text-ink-3">Each was named once: too few to rank, so the order says nothing.</p>}
              <ol className="grid gap-1">
                {w.rows.map((r, i) => (
                  <li key={r.code}>
                    <Link href={`/jobs/${r.code}`} className={ROW}>
                      <span aria-hidden className="size-9 shrink-0 rounded-[10px] bg-sunk grid place-items-center font-display font-[800] text-[14px] text-ink-2 tabular-nums">{i + 1}</span>
                      <span className="grid gap-0.5 min-w-0 flex-1">
                        <span className="text-[13.5px] font-semibold leading-[1.25] line-clamp-2">{r.title}</span>
                        <span className="flex items-center gap-1.5 text-[12px] text-ink-3 min-w-0"><FieldMark id={r.field_id} hue={{ solid: r.hue_deep, room: r.hue_room, deep: r.hue_deep }} size={16} /><Money minor={r.price} currency={r.currency} size={12} weight={600} /></span>
                      </span>
                      <span className="grid justify-items-end gap-1 shrink-0">
                        <span className="text-[13px] font-bold text-ink tabular-nums">{r.n}<span className="sr-only"> post{r.n === 1 ? "" : "s"} name it</span></span>
                        <StateMark state={r.state} size="sm" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ),
        }))} />
      </Card>

      <Card title="Worth following" sub={f.myFieldCount ? "From your fields" : "Most confirmed work"}>
        {f.worth.length === 0 ? <p className={NONE}>Nobody yet. This fills from listed companies working in your fields.</p> : (
          <ul className="grid gap-1">
            {f.worth.map((c) => (
              <li key={c.id}>
                <Link href={`/record/${c.handle}`} className={ROW}>
                  <Monogram name={c.name} size={40} />
                  <span className="grid gap-0.5 min-w-0 flex-1">
                    <span className="text-[13.5px] font-semibold leading-[1.25] truncate"><Faced face={c.face}>{c.name}</Faced></span>
                    <span className="text-[12px] text-ink-3 truncate">{c.shared ? `${c.shared} shared field${c.shared === 1 ? "" : "s"}` : `@${c.handle}`}</span>
                  </span>
                  <span className="grid justify-items-end gap-0.5 shrink-0 text-[12px] text-ink-3 leading-tight">
                    {c.score !== null && <span><b className="font-display font-[800] text-[15px] text-ink tabular-nums">{c.score}</b> score</span>}
                    <span className="tabular-nums">{c.delivered} done</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {notices && (
        <Card title="Notifications" sub="On your posts" more={<Link href="/notifications" className="shrink-0 text-[13px] font-semibold underline">Every notification</Link>}>
          {notices.length === 0 ? <p className={NONE}>Nothing yet. A reply to your post, or an offer on a job you posted here, shows here.</p> : (
            <ul className="grid gap-0.5 -mx-2">
              {notices.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} className={LINE}>
                    <span aria-hidden className={`${BAR} ${n.read_at ? "bg-line" : "bg-brand"}`} />
                    <span className={`truncate ${n.read_at ? "text-ink-2" : "font-semibold text-ink"}`}>{n.title}{!n.read_at && <span className="sr-only"> (unread)</span>}</span>
                    <span className="text-[12px] text-ink-3 tabular-nums">{ago(served, n.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card title="Topics" sub="Posted under in the last 30 days">
        {f.topics.length === 0 ? <p className={NONE}>No post carried a topic in the last 30 days.</p> : (
          <ul className="grid gap-0.5 -mx-2">
            {f.topics.map((t) => (
              <li key={t.topic} className="flex items-center justify-between gap-2 rounded-[12px] pl-2 pr-1 min-h-10 transition-colors hover:bg-[color:var(--tint-brand)]">
                <Link href={`/wire?topic=${t.topic}`} scroll={false} className="flex items-center gap-2.5 min-w-0 flex-1 py-2 text-[13px]">
                  <span aria-hidden className={BAR} style={{ background: WIRE_HUE.solid }} />
                  <span className="font-semibold truncate">#{t.topic}</span>
                  <span className="text-ink-3 tabular-nums shrink-0">{t.n}<span className="sr-only"> post{t.n === 1 ? "" : "s"}</span></span>
                </Link>
                {actor?.companyId && <FollowToggle on={t.followed} topic={`tag:${t.topic}`} name={`#${t.topic}`} gate={gate()} />}
              </li>
            ))}
          </ul>
        )}
        {f.fieldPosts.size > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            {fields.filter((x) => f.fieldPosts.has(x.id)).map((x) => (
              <Link key={x.id} href={`/wire?field=${x.id}`} scroll={false} className="co-field inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] font-semibold transition-[filter] hover:brightness-95" style={{ "--f-solid": x.hue_solid, "--f-deep": x.hue_deep } as React.CSSProperties}>
                {x.name} <span className="font-normal tabular-nums opacity-80">{f.fieldPosts.get(x.id)}</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}

/** Beside a post on its own page, as X's "Relevant people": who posted it, its badges named, its record in two figures, the row a door to it. */
export function Poster({ a }: { a: Author }) {
  return (
    <Card title="Who posted it">
      <div className="grid gap-2.5">
        <Link href={`/record/${a.handle}`} className={ROW}>
          <Monogram name={a.name} size={40} />
          <span className="grid gap-0.5 min-w-0 flex-1">
            <span className="text-[14px] font-bold leading-[1.25] truncate"><Faced face={a.face}>{a.name}</Faced>{a.demo && <DemoMark />}</span>
            <span className="text-[12.5px] text-ink-3 truncate">@{a.handle}</span>
          </span>
          <span className="grid justify-items-end gap-0.5 shrink-0 text-[12px] text-ink-3 leading-tight">
            {a.score !== null && <span><b className="font-display font-[800] text-[15px] text-ink tabular-nums">{a.score}</b> score</span>}
            <span className="tabular-nums">{a.delivered} done</span>
          </span>
        </Link>
        {hasBadges(a.badges) && <span className="flex flex-wrap gap-1.5"><BadgePills b={a.badges} /></span>}
      </div>
    </Card>
  );
}
