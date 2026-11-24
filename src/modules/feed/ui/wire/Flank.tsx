// The Wire's right flank: what is moving in the market (jobs settled lately, in the dark room; the jobs named most on the Wire
// over three windows), the companies worth following from your fields, what happened to your own posts, and the topics people post under, each one followable.
import { Approx } from "@/ui/Approx";
import Link from "next/link";
import type { Actor } from "@/core/session";
import { PRoom, Label, Money, FieldMark, StateMark, compact } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { Faced } from "@/ui/FaceName";
import { followAction, unfollowAction } from "@/app/_actions/feed";
import type { WireFlankData } from "../../wire-queries";
import { Windows } from "./Windows";
import { Monogram, ago } from "./WirePost";

const money = (minor: string, currency: string) => { const m = compact(minor, currency); return `${m.negative ? "−" : ""}${m.symbol}${m.figure}${m.unit}`; };

type Gate = { ok: true } | { ok: false; why: string };

function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] bg-surface p-5 grid gap-3 min-w-0">
      <div className="flex items-baseline justify-between gap-3 flex-wrap"><h2 className="font-display font-[800] text-[17px] tracking-[-0.02em]">{title}</h2>{sub && <span className="text-[11.5px] text-ink-3">{sub}</span>}</div>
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
      <PRoom tone="dark" flush className="p-6 grid gap-3">
        <Label tone="var(--color-oink-2)" className="tracking-[0.16em]">What is moving in the market</Label>
        {lead ? (
          <>
            <Link href={`/jobs/${lead.code}`} className="grid gap-1 hover:underline">
              <span className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-tight" style={{ color: "#ddf6ea" }}>{money(lead.price, lead.currency)}<Approx minor={lead.price} currency={lead.currency} style={{ fontSize: 14, fontWeight: 600 }} /> {lead.state === "paid" ? "settled" : "ticked by both"} on <span className="whitespace-nowrap">{lead.code}</span></span>
              <span className="text-[13.5px] text-oink">{lead.title}</span>
            </Link>
            {f.settled.length > 1 && (
              <ul className="grid gap-1.5 pt-2" style={{ borderTop: "1px solid var(--color-oline)" }}>
                {f.settled.slice(1).map((s) => (
                  <li key={s.code}><Link href={`/jobs/${s.code}`} className="flex items-start justify-between gap-3 text-[12.5px] hover:underline"><span className="truncate text-oink-2"><span className="font-mono whitespace-nowrap" style={{ color: s.hue_room }}>{s.code}</span> {s.title}</span><span className="grid justify-items-end shrink-0 leading-tight"><span className="font-semibold text-oink whitespace-nowrap">{money(s.price, s.currency)}</span><Approx minor={s.price} currency={s.currency} style={{ fontSize: 11, opacity: 0.7 }} /></span></Link></li>
                ))}
              </ul>
            )}
            <span className="text-[11.5px] text-oink-2">From the record: jobs both sides ticked in the last 30 days that you may see.</span>
          </>
        ) : <p className="text-[13px] text-oink-2">Nothing you may see settled in the last 30 days. A quiet month is a fact about the market, not a gap.</p>}
      </PRoom>

      <Panel title="Named most on the Wire" sub="jobs posts point at">
        <Windows initial={f.windows.find((w) => w.id === "7d" && w.rows.length) ? "7d" : "30d"} panels={f.windows.map((w) => ({
          id: w.id, label: w.label,
          body: w.rows.length === 0 ? <p className="text-[12.5px] text-ink-3">No post named a job in the last {w.label}.</p> : (
            <div className="grid gap-2">
              {w.thin && <p className="text-[11.5px] text-ink-3">Each was named once: too few to rank. They are listed by code.</p>}
              <ol className="grid">
                {w.rows.map((r, i) => (
                  <li key={r.code} className="border-t border-line-2 first:border-t-0">
                    <Link href={`/jobs/${r.code}`} className="grid grid-cols-[22px_minmax(0,1fr)_auto] gap-2.5 items-center py-2.5 hover:bg-paper rounded-[12px]">
                      <span className="w-[22px] h-[22px] rounded-[7px] bg-sunk grid place-items-center font-mono text-[10.5px] font-bold text-ink-3">{i + 1}</span>
                      <span className="grid gap-0.5 min-w-0"><span className="text-[13px] font-semibold truncate">{r.title}</span><span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3"><FieldMark id={r.field_id} hue={{ solid: r.hue_deep, room: r.hue_room, deep: r.hue_deep }} size={16} />{r.code} · <Money minor={r.price} currency={r.currency} size={11} weight={600} /></span></span>
                      <span className="grid justify-items-end gap-0.5"><span className="hue-ink font-mono text-[13px] font-extrabold" style={{ "--hue-ink": r.hue_deep } as React.CSSProperties}>{r.n}</span><StateMark state={r.state} size="sm" /></span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ),
        }))} />
      </Panel>

      <Panel title="Worth following" sub={f.myFieldCount ? "from your fields" : "most confirmed work"}>
        {f.worth.length === 0 ? <p className="text-[12.5px] text-ink-3">Nobody yet. This fills from listed companies working in your fields.</p> : (
          <ul className="grid">
            {f.worth.map((c) => (
              <li key={c.id} className="border-t border-line-2 first:border-t-0">
                <Link href={`/record/${c.handle}`} className="grid grid-cols-[30px_minmax(0,1fr)_auto] gap-2.5 items-center py-2.5 hover:bg-paper rounded-[12px]">
                  <Monogram name={c.name} size={30} />
                  <span className="grid gap-0.5 min-w-0"><span className="text-[13px] font-semibold truncate"><Faced face={c.face}>{c.name}</Faced></span><span className="text-[11.5px] text-ink-3 truncate">{c.shared ? `${c.shared} shared field${c.shared === 1 ? "" : "s"}` : `@${c.handle}`}</span></span>
                  <span className="grid justify-items-end gap-0.5 text-[11px] text-ink-3">{c.score !== null && <b className="font-mono text-[13px] text-ink">{c.score}</b>}<span className="tabular-nums">{c.delivered} done</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {notices && (
        <Panel title="Notifications" sub="on your posts">
          {notices.length === 0 ? <p className="text-[12.5px] text-ink-3">Nothing yet. A reply to your post, or an offer on a job you posted here, shows here.</p> : (
            <ul className="grid">
              {notices.map((n) => (
                <li key={n.id} className="border-t border-line-2 first:border-t-0">
                  <Link href={n.href} className="grid grid-cols-[8px_minmax(0,1fr)_auto] gap-2.5 items-baseline py-2.5 hover:bg-paper rounded-[12px]">
                    <span aria-hidden className={`inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 self-center ${n.read_at ? "" : "bg-brand"}`} />
                    <span className={`text-[13px] truncate ${n.read_at ? "text-ink-2" : "font-semibold"}`}>{n.title}{!n.read_at && <span className="sr-only"> (unread)</span>}</span>
                    <span className="font-mono text-[11px] text-ink-3">{ago(served, n.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/notifications" className="text-[12.5px] font-semibold text-ink-2 hover:underline justify-self-start">Every notification</Link>
        </Panel>
      )}

      <Panel title="Topics" sub="posted under in the last 30 days">
        {f.topics.length === 0 ? <p className="text-[12.5px] text-ink-3">No post carried a topic in the last 30 days.</p> : (
          <ul className="grid gap-1.5">
            {f.topics.map((t) => (
              <li key={t.topic} className="flex items-center justify-between gap-2">
                <Link href={`/wire?topic=${t.topic}`} scroll={false} className="text-[13px] font-semibold hover:underline truncate">#{t.topic} <span className="font-mono text-[11.5px] font-normal text-ink-3">{t.n}</span></Link>
                {actor?.companyId && (t.followed
                  ? <ActForm gate={gate()} action={unfollowAction} submit="Following" tone="quiet" follow={false} className="[&>div]:mt-0 [&_button]:px-3 [&_button]:py-1 [&_button]:text-[12px]"><input type="hidden" name="topic" value={`tag:${t.topic}`} /></ActForm>
                  : <ActForm gate={gate()} action={followAction} submit="Follow" tone="line" follow={false} className="[&>div]:mt-0 [&_button]:px-3 [&_button]:py-1 [&_button]:text-[12px]"><input type="hidden" name="topic" value={`tag:${t.topic}`} /></ActForm>)}
              </li>
            ))}
          </ul>
        )}
        {f.fieldPosts.size > 0 && (
          <div className="flex gap-1.5 flex-wrap pt-1">
            {fields.filter((x) => f.fieldPosts.has(x.id)).map((x) => <Link key={x.id} href={`/wire?field=${x.id}`} scroll={false} className="inline-flex items-center gap-1.5 rounded-full px-2.5 h-7 text-[12px] font-semibold" style={{ background: x.hue_room, color: x.hue_deep }}>{x.name} <span className="font-mono font-normal">{f.fieldPosts.get(x.id)}</span></Link>)}
          </div>
        )}
      </Panel>
    </section>
  );
}
