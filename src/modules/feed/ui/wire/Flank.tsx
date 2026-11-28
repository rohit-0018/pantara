// The Wire's right flank, drawn in the Market's side-column grammar (jobs/ui/market/MarketAside) so the two pages read as one family:
// cards on the surface with a heading in the display face, rows that warm toward the brand under the pointer, a figure as a glance tile,
// a colour bar before a named row. What it lists is the Wire's own: what is moving in the market (jobs settled lately), the news coming in
// (samples until a feed is connected: client call 2026-11-26, 35:03, in the place of the window switch, which carried nothing of its own),
// the jobs named most on the Wire this week, the companies worth following from your fields, what happened to your own posts, and the
// topics people post under, each one followable. Few grey lines (35:19 "too much grey text"): no footnote under a list, no line under a
// heading that only repeats it.
import Link from "next/link";
import { Approx } from "@/ui/Approx";
import type { Actor } from "@/core/session";
import { Money, FieldMark, StateMark, compact } from "@/ui/proto";
import { Faced } from "@/ui/FaceName";
import type { WireFlankData } from "../../wire-queries";
import { News } from "./News";
import { Monogram } from "./Monogram";
import { FollowToggle } from "./FollowToggle";
import { ago, WIRE_HUE } from "./WirePost";
import { BadgePills, hasBadges } from "./Badges";
import type { Author } from "./AuthorPeek";

const money = (minor: string, currency: string) => { const m = compact(minor, currency); return `${m.negative ? "−" : ""}${m.symbol}${m.figure}${m.unit}`; };

type Gate = { ok: true } | { ok: false; why: string };

// the Market's side cards, rows and line rows, as MarketAside and FieldBar draw them; closer together than they were (35:19 "too much
// space"): 16px inside a card, 12px between its parts
const CARD = "mk-lift rounded-[22px] bg-surface p-4 grid gap-3 min-w-0";
const HEAD = "font-display font-[800] text-[17px] leading-[1.15] tracking-[-0.03em]";
const ROW = "flex items-center gap-3 rounded-[14px] p-1.5 -mx-1.5 transition-colors hover:bg-[color:var(--tint-brand)]";
const LINE = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[12px] px-2 min-h-9 py-1.5 text-[13px] transition-colors hover:bg-[color:var(--tint-brand)]";
const BAR = "inline-block w-[3px] h-[11px] rounded-[2px] shrink-0";
const NONE = "text-[13px] text-ink-2 leading-[1.5]";

export function Card({ title, sub, more, children }: { title: string; sub?: string; /** a link set right of the heading, as the Market's "All" */ more?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={CARD} aria-label={title}>
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5 min-w-0"><h2 className={HEAD}>{title}</h2>{sub && <p className="text-[12.5px] text-ink-2">{sub}</p>}</div>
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
    <section className="grid gap-3 content-start min-w-0" aria-label="Around the Wire">
      <Card title="What is moving in the market">
        {lead ? (
          <>
            {/* the latest settled job as the Market's glance tile, in its field's colour: what it settled at, then what it was */}
            <Link href={`/jobs/${lead.code}`} className="wire-tile rounded-[18px] p-4 grid gap-1.5" style={{ "--tile": lead.hue_deep } as React.CSSProperties}>
              <span className="text-[12px] font-semibold text-verified-deep">{lead.state === "paid" ? "Settled" : "Ticked by both"}</span>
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
                      <span className="grid justify-items-end leading-tight"><span className="font-semibold text-ink whitespace-nowrap tabular-nums">{money(s.price, s.currency)}</span><Approx minor={s.price} currency={s.currency} style={{ fontSize: 11, color: "var(--color-ink-2)" }} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : <p className={NONE}>Nothing settled in the last 30 days.</p>}
      </Card>

      {/* the news coming in, where the window switch (24 hours · 7 days · 30 days) sat: world headlines read from public feeds every ten
          minutes (feed.news), each a link to its publisher; samples, each marked so, only until the first feed has been read */}
      <Card title="News" more={<span className="shrink-0 rounded-full px-2.5 h-6 inline-flex items-center text-[12px] font-semibold bg-sunk text-ink-2">{f.news.length ? "Live" : "Samples"}</span>}>
        {f.news.length ? <News live items={f.news.map((h) => ({ id: h.id, topic: h.source, title: h.title, breaking: h.breaking, url: h.url, at: h.at }))} /> : <News />}
      </Card>

      {/* one window, no switch: this week's, or the month's when nothing was named this week */}
      {(() => { const w = f.windows.find((x) => x.id === "7d" && x.rows.length) ?? f.windows.find((x) => x.id === "30d"); return w && (
      <Card title="Named most on the Wire" sub={`Last ${w.label}`}>
        {w.rows.length === 0 ? <p className={NONE}>No post named a job in the last {w.label}.</p> : (
            <div className="grid gap-2">
              {w.thin && <p className="text-[12px] text-ink-2">Each named once, so not ranked.</p>}
              <ol className="grid gap-1">
                {w.rows.map((r, i) => (
                  <li key={r.code}>
                    <Link href={`/jobs/${r.code}`} className={ROW}>
                      <span aria-hidden className="size-9 shrink-0 rounded-[10px] bg-sunk grid place-items-center font-display font-[800] text-[14px] text-ink-2 tabular-nums">{i + 1}</span>
                      <span className="grid gap-0.5 min-w-0 flex-1">
                        <span className="text-[13.5px] font-semibold leading-[1.25] line-clamp-2">{r.title}</span>
                        <span className="flex items-center gap-1.5 text-[12px] text-ink-2 min-w-0"><FieldMark id={r.field_id} hue={{ solid: r.hue_deep, room: r.hue_room, deep: r.hue_deep }} size={16} /><Money minor={r.price} currency={r.currency} size={12} weight={600} /></span>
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
          )}
      </Card>
      ); })()}

      <Card title="Worth following" sub={f.myFieldCount ? "From your fields" : "Most confirmed work"}>
        {f.worth.length === 0 ? <p className={NONE}>Nobody yet.</p> : (
          <ul className="grid gap-1">
            {f.worth.map((c) => (
              <li key={c.id}>
                <Link href={`/record/${c.handle}`} className={ROW}>
                  <Monogram name={c.name} size={40} />
                  <span className="grid gap-0.5 min-w-0 flex-1">
                    <span className="text-[13.5px] font-semibold leading-[1.25] truncate"><Faced face={c.face}>{c.name}</Faced></span>
                    <span className="text-[12px] text-ink-2 truncate">{c.shared ? `${c.shared} shared field${c.shared === 1 ? "" : "s"}` : `@${c.handle}`}</span>
                  </span>
                  <span className="grid justify-items-end gap-0.5 shrink-0 text-[12px] text-ink-2 leading-tight">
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
        <Card title="Notifications" more={<Link href="/notifications" className="shrink-0 text-[13px] font-semibold underline">Every notification</Link>}>
          {notices.length === 0 ? <p className={NONE}>Nothing yet on your posts.</p> : (
            <ul className="grid gap-0.5 -mx-2">
              {notices.map((n) => (
                // unread reads in bold ink, read in a lighter weight: no mark beside it signals the state (user 2026-11-27, no signal dots)
                <li key={n.id}>
                  <Link href={n.href} className={LINE.replace("grid-cols-[auto_minmax(0,1fr)_auto]", "grid-cols-[minmax(0,1fr)_auto]")}>
                    <span className={`truncate ${n.read_at ? "text-ink-2" : "font-semibold text-ink"}`}>{n.title}{!n.read_at && <span className="sr-only"> (unread)</span>}</span>
                    <span className="text-[12px] text-ink-2 tabular-nums">{ago(served, n.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card title="Topics" sub="Last 30 days">
        {f.topics.length === 0 ? <p className={NONE}>No topics in the last 30 days.</p> : (
          <ul className="grid gap-0.5 -mx-2">
            {f.topics.map((t) => (
              <li key={t.topic} className="flex items-center justify-between gap-2 rounded-[12px] pl-2 pr-1 min-h-10 transition-colors hover:bg-[color:var(--tint-brand)]">
                <Link href={`/wire?topic=${t.topic}`} scroll={false} className="flex items-center gap-2.5 min-w-0 flex-1 py-2 text-[13px]">
                  <span aria-hidden className={BAR} style={{ background: WIRE_HUE.solid }} />
                  <span className="font-semibold truncate">#{t.topic}</span>
                  <span className="text-ink-2 tabular-nums shrink-0">{t.n}<span className="sr-only"> post{t.n === 1 ? "" : "s"}</span></span>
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
            <span className="text-[14px] font-bold leading-[1.25] truncate"><Faced face={a.face}>{a.name}</Faced></span>
            <span className="text-[12.5px] text-ink-2 truncate">@{a.handle}</span>
          </span>
          <span className="grid justify-items-end gap-0.5 shrink-0 text-[12px] text-ink-2 leading-tight">
            {a.score !== null && <span><b className="font-display font-[800] text-[15px] text-ink tabular-nums">{a.score}</b> score</span>}
            <span className="tabular-nums">{a.delivered} done</span>
          </span>
        </Link>
        {hasBadges(a.badges) && <span className="flex flex-wrap gap-1.5"><BadgePills b={a.badges} /></span>}
      </div>
    </Card>
  );
}
