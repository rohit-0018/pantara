// Today's sections (design/42 C3): who is waiting on you, news from people you track, close friends' life updates, reading on your topics,
// and what your watches found. Each says what it is for when it is empty, and how to fill it.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { addTopicAction, removeTopicAction } from "@/app/_actions/crm";
import { ChannelMark, Face, ago } from "./marks";
import type { EventChannel } from "../schema";

function Block({ title, sub, className = "", children, id }: { title: string; sub?: string; className?: string; children: React.ReactNode; id?: string }) {
  return <section aria-labelledby={id} className={`crm-block ${className}`}><h2 id={id}>{title}{sub && <small>{sub}</small>}</h2>{children}</section>;
}
const Quiet = ({ children }: { children: React.ReactNode }) => <p className="text-[14px] text-ink-2 leading-[1.5] pb-3 max-w-[56ch]">{children}</p>;
const clip = (s: string, n = 180) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function Waiting({ rows }: { rows: { id: string; name: string; org: string | null; body: string; channel: EventChannel; at: Date }[] }) {
  return (
    <Block title="Waiting on you" sub={rows.length ? `${rows.length}` : undefined} id="crm-waiting">
      {rows.length === 0 ? <Quiet>Nobody is waiting on a reply. A message from a contact lands here until you answer it, on whichever channel it came in.</Quiet> : (
        <div className="crm-list">
          {rows.map((r) => (
            <Link key={r.id} href={`/contacts/${r.id}#reply`} className="crm-row">
              <Face name={r.name} size={36} />
              <span className="grid gap-0.5 min-w-0 flex-1">
                <span className="flex items-center gap-2 min-w-0"><b className="text-[14.5px] truncate">{r.name}</b><ChannelMark channel={r.channel} size={20} title /><span className="ml-auto text-[12.5px] text-ink-3 shrink-0">{ago(r.at)}</span></span>
                <span className="text-[13.5px] text-ink-2 line-clamp-2">{clip(r.body, 160)}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </Block>
  );
}

export function Updates({ rows, priority }: { rows: { key: string; who: string; contactId: string | null; what: string; text: string; href: string; at: Date; channel: string }[]; priority: number }) {
  return (
    <Block title="From people you track" sub={priority ? `${priority} priority` : undefined} id="crm-updates">
      {rows.length === 0 ? <Quiet>{priority ? "Nothing new from your priority contacts this week. Their Wire posts, jobs and logged updates arrive here as they happen." : "Mark the founders and prospects you follow as Priority: their posts, new jobs, delivered work and updates gather here every day."}</Quiet> : (
        <ol className="crm-list">
          {rows.map((u) => (
            <li key={u.key} className="crm-row">
              <ChannelMark channel={u.channel as EventChannel} size={30} title />
              <div className="grid gap-0.5 min-w-0 flex-1">
                <p className="text-[13.5px] text-ink-2 min-w-0">{u.contactId ? <Link href={`/contacts/${u.contactId}`} className="font-[700] text-ink hover:underline">{u.who}</Link> : <b className="text-ink">{u.who}</b>} {u.what} <span className="text-ink-3">· {ago(u.at)}</span></p>
                <Link href={u.href} className="text-[14.5px] leading-[1.45] hover:underline [overflow-wrap:anywhere]">{clip(u.text)}</Link>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Block>
  );
}

export function Life({ rows, close }: { rows: { id: string; contact_id: string; name: string; body: string; title: string | null; at: Date }[]; close: number }) {
  return (
    <Block title="Close friends" sub="only you see this" className="crm-life" id="crm-life">
      {rows.length === 0 ? <Quiet>{close ? "No big news from your close friends this month. When one of them moves, marries, has a child or starts something, it shows here first, not wherever an algorithm puts it." : "Mark the people closest to you as Close friend. Their life news is kept here for you alone, and the mark is never shared with your team."}</Quiet> : (
        <ul className="crm-list">
          {rows.map((l) => (
            <li key={l.id} className="crm-row">
              <Face name={l.name} size={36} />
              <div className="grid gap-0.5 min-w-0">
                <span className="text-[13px] text-ink-2"><Link href={`/contacts/${l.contact_id}`} className="font-[700] text-ink hover:underline">{l.name}</Link> · {ago(l.at)}</span>
                <p className="text-[15px] font-[600] leading-[1.4]">{l.title ? `${l.title}: ` : ""}{clip(l.body)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

export function Reading({ rows, topics, favourites }: { rows: { key: string; who: string; contactId: string | null; title: string | null; text: string; href: string | null; at: Date; channel: string; topic: string | null }[]; topics: string[]; favourites: number }) {
  return (
    <Block title="Reading" sub={topics.length ? undefined : "add a topic"} id="crm-reading">
      <div className="flex gap-2 flex-wrap items-center">
        {topics.map((t) => (
          <ActForm key={t} action={removeTopicAction} submit={`Remove ${t}`} tone="quiet" silent label={<span className="crm-chip pl-3">{t}<span aria-hidden className="text-ink-3">×</span></span>} className="[&_button]:!p-0 [&_button]:!h-auto [&_button]:!bg-transparent">
            <input type="hidden" name="topic" value={t} />
          </ActForm>
        ))}
        <ActForm action={addTopicAction} submit="Add" tone="line" className="flex items-center gap-2 [&>div]:mt-0">
          <label className="sr-only" htmlFor="crm-topic">A topic</label>
          <input id="crm-topic" name="topic" className="crm-input h-[34px] w-[150px] text-[13.5px]" placeholder="robotics, AI, supply" maxLength={40} required minLength={2} />
        </ActForm>
      </div>
      {rows.length === 0 ? <Quiet>{favourites ? `Nothing from your favourites${topics.length ? " on these topics" : ""} this month.` : "Mark the people whose writing you value as Favourite. What they post and publish lands here, on the topics you pick."}</Quiet> : (
        <ul className="crm-list">
          {rows.map((r) => (
            <li key={r.key} className="crm-row">
              <ChannelMark channel={r.channel as EventChannel} size={30} title />
              <div className="grid gap-0.5 min-w-0">
                {r.href ? <a href={r.href} target={r.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="text-[14.5px] font-[600] leading-snug hover:underline [overflow-wrap:anywhere]">{r.title ?? clip(r.text, 110)}</a> : <b className="text-[14.5px] leading-snug">{r.title ?? clip(r.text, 110)}</b>}
                <span className="text-[12.5px] text-ink-3">{r.contactId ? <Link href={`/contacts/${r.contactId}`} className="font-semibold text-ink-2 hover:underline">{r.who}</Link> : r.who}{r.topic ? ` · ${r.topic}` : ""} · {ago(r.at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

export function Finds({ rows, watches }: { rows: { id: string; line: string; href: string | null; found_at: Date; label: string }[]; watches: number }) {
  return (
    <Block title="Ways in" sub={watches ? `${watches} ${watches === 1 ? "watch" : "watches"} running` : undefined} id="crm-finds">
      {rows.length === 0 ? <Quiet>{watches ? "Your watches found nothing new this week. They keep looking every day for 14 days." : "Watch a lead from their page: for 14 days Pantara looks every day for companies you both worked with, teammates who know them, and your contacts at their company."}</Quiet> : (
        <ul className="crm-list">
          {rows.map((f) => (
            <li key={f.id} className="crm-row">
              <span aria-hidden className="mt-1.5 size-2 rounded-full bg-brand shrink-0" />
              <div className="grid gap-0.5 min-w-0">
                {f.href ? <Link href={f.href} className="text-[14px] leading-[1.45] hover:underline">{f.line}</Link> : <p className="text-[14px] leading-[1.45]">{f.line}</p>}
                <span className="text-[12.5px] text-ink-3">Watching {f.label} · {ago(f.found_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Link href="/contacts/watches" className="text-[13px] font-semibold text-ink-2 underline underline-offset-4 hover:text-ink pb-3 w-fit">All watches</Link>
    </Block>
  );
}
