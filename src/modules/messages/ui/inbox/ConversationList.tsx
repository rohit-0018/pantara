// The left pane, read like a messenger's (the X layout, in the house's colours): the title with its round controls (the view menu with
// New message, and whatever the page adds, Who may reach you), a pill search, the views as tabs, then the doors that need you
// (What needs an answer, with the counters sentence; Outside, when something is held) and one row per conversation: the round face,
// the name with its marks, the age, and the latest line under it. An unread row is bold with its count; the open one is filled.
import Link from "next/link";
import Form from "next/form";
import "./inbox-depth.css";
import { cx, StateMark } from "@/ui/proto";
import { Button, Field, Input } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { fmtDate, type Fmt } from "@/core/when";
import type { conversationsFor, searchMessages } from "../../queries";
import { since } from "./since";
import { Faced, FaceMark, faceInk } from "@/ui/FaceName";
import { ChevronDown, ComposeIcon, MutedMark, iconBtn } from "./marks";
import { Face } from "./Face";
import { MenuSet } from "./MenuSet";
import { AutoList } from "@/ui/fx/AutoList";

export type Row = Awaited<ReturnType<typeof conversationsFor>>[number];
type Hit = Awaited<ReturnType<typeof searchMessages>>[number];

const KINDS = [["direct", "People"], ["job", "Job rooms"], ["society", "Societies"]] as const;
const BADGE = "shrink-0 inline-flex items-center h-5 px-2 rounded-full bg-brand text-[#1b1420] text-[11.5px] font-bold whitespace-nowrap"; // ink on persimmon: white reads 3.2:1

export function titleOf(c: { kind: string; title: string | null; job_code?: string | null; others: { name: string }[] }): string {
  if (c.kind === "job") return c.title?.startsWith(`${c.job_code} · `) ? c.title.slice((c.job_code ?? "").length + 3) : c.title ?? "";
  return c.title ?? c.others.map((o) => o.name).join(", ");
}

export function ConversationList({ all, rows, kind, archived, q, hits, openId, tz, now, me, next, paged, requests, onRequests = false, outside = 0, onOutside = false, write, level = 2, summary, tools }: {
  all: Row[]; rows: Row[]; kind: string; archived: boolean; q?: string; hits: Hit[]; openId?: string; tz: Fmt; now: number; me: string;
  /** what waits on this company (the Requests view's figure), and whether that view is the one open */ requests: number; onRequests?: boolean;
  /** messages held under this company's contact rule (the Outside view's figure), and whether that view is open */ outside?: number; onOutside?: boolean;
  /** the New message door: the handle being written to, and whether no company has it */ write?: { with?: string; missing?: boolean };
  /** the last conversation on this page when older ones follow; `paged` when this is not the first page (P3-8) */ next?: string | null; paged?: boolean;
  /** 1 on the Inbox's own page, where the list's title is the page's h1 */ level?: 1 | 2;
  /** the counters What needs an answer says, and its door (the oldest decision in the Requests view) */ summary?: { unread: number; rooms: number; oldest: string | null; href: string };
  /** more round controls for the head, after New message (Who may reach you) */ tools?: React.ReactNode;
}) {
  const keep = (k: string) => (k ? `/inbox?kind=${k}${archived ? "&archived=1" : ""}` : archived ? "/inbox?archived=1" : "/inbox");
  const qs = [kind ? `kind=${kind}` : "", archived ? "archived=1" : ""].filter(Boolean).join("&");
  const Title = level === 1 ? "h1" : "h2";
  // nothing to filter or search on a new account: the empty state beside it says what goes here (26 V-49)
  const any = all.length > 0 || archived || !!q || requests > 0 || outside > 0;
  return (
    <div className="flex flex-col min-w-0 lg:h-full lg:min-h-0">
      <div className="grid gap-3 px-4 pt-4 pb-3">
        <MenuSet className="flex items-center justify-between gap-2 min-h-10">
          <Title className="font-sans font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink">Inbox</Title>
          <div className="flex items-center gap-1 min-w-0">
            <NewMessage write={write} />
            {tools}
          </div>
        </MenuSet>
        {any && (
          <Form action="/inbox" scroll={false} role="search" className="relative">
            <Icon name="search" size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
            <input name="q" type="search" aria-label="Search your messages" defaultValue={q ?? ""} placeholder="Search your messages" maxLength={120}
              className="mk-doorsearch w-full h-11 rounded-full bg-surface pl-11 pr-4 text-[14px] text-ink placeholder:text-ink-3 outline-none shadow-[inset_0_0_0_1.5px_var(--color-line)] focus:shadow-[inset_0_0_0_2px_var(--color-brand)]" />
            <button type="submit" className="sr-only">Search</button>
          </Form>
        )}
        {any && <ViewTabs all={all} kind={kind} archived={archived} onRequests={onRequests} onOutside={onOutside} requests={requests} outside={outside} />}
      </div>
      {/* a phone reads the list as part of the page; a wide screen scrolls it inside its own pane, beside the open conversation (26 V-9) */}
      <div className="grid content-start gap-1 px-2 pb-3 min-w-0 lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
        {q && (
          <div className="grid gap-0.5 pb-2 mb-1 border-b border-line-2">
            <p className="flex items-baseline justify-between gap-3 px-3 pb-1 text-[13px] font-semibold text-ink-3">{hits.length ? "Messages that match" : "Nothing matches."}<Link href="/inbox" className="underline text-ink-2">Clear the search</Link></p>
            <ul className="grid gap-0.5" aria-label="Search results">
              {hits.map((h) => (
                <li key={h.id} className="min-w-0">
                  <Link href={`/inbox/${h.conversation_id}`} className="ib-row grid gap-0.5 rounded-[16px] px-3 py-2.5 min-w-0">
                    <span className="flex items-baseline justify-between gap-3 min-w-0"><span className="text-[14px] font-[700] text-ink truncate"><Faced face={h.company_face}>{h.company_name}</Faced></span><span className="text-[12.5px] text-ink-2 shrink-0">{fmtDate(h.created_at, tz)}</span></span>
                    <span className="text-[13.5px] leading-[1.4] text-ink-2 line-clamp-2 [overflow-wrap:anywhere]">{h.body.slice(0, 160)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {/* the doors that need you, pinned over the conversations as a messenger pins its requests; the counters sentence is the one the journeys read */}
        {!q && summary && any && (
          <ul className="grid gap-0.5" aria-label="Waiting on you">
            <Door href={summary.href} on={onRequests} icon={<Icon name="inbox" size={22} />} title="What needs an answer"
              right={summary.oldest ? <span className="shrink-0 text-[13px] text-ink-2" title={`The oldest has waited ${summary.oldest}`}>{summary.oldest}</span> : null}
              badge={requests > 0 ? <span aria-hidden className={BADGE}>{requests}</span> : null}>
              <b className="font-semibold text-ink">{requests}</b> request{requests === 1 ? "" : "s"} waiting on you · <b className="font-semibold text-ink">{summary.unread}</b> unread · <b className="font-semibold text-ink">{summary.rooms}</b> job {summary.rooms === 1 ? "room" : "rooms"}
            </Door>
            {(outside > 0 || onOutside) && (
              <Door href="/inbox?view=outside" on={onOutside} icon={<Icon name="shield" size={22} />} title="Outside" badge={outside > 0 ? <span aria-hidden className={BADGE}>{outside}</span> : null}>
                {outside} {outside === 1 ? "message" : "messages"} held by who may reach you, read by you alone
              </Door>
            )}
          </ul>
        )}
        <AutoList as="ul" className="grid gap-0.5 empty:hidden" aria-label="Conversations">
          {rows.length === 0 && all.length > 0 && <li className="px-3 py-3 text-[14px] text-ink-2">{archived ? "Nothing archived." : "No conversations in this view."}</li>}
          {rows.map((c) => {
            const on = c.id === openId;
            const name = titleOf(c);
            const other = c.others[0];
            const solo = c.kind !== "job" && !c.title && c.others.length === 1 ? other : undefined; // a face's ink only on a company's own name
            const fromMe = c.last?.company_id === me;
            const line = c.last ? `${fromMe ? "You: " : ""}${c.last.body.slice(0, 90) || "a file"}` : c.kind === "job" ? "The room is open. Say hello." : "No messages yet";
            return (
              <li key={c.id} className="grid min-w-0">
                <Link href={`/inbox/${c.id}${qs ? `?${qs}` : ""}`} aria-current={on ? "page" : undefined} className="ib-row flex items-center gap-3 rounded-[16px] px-3 py-3 min-w-0">
                  <Face kind={c.kind} name={c.kind === "job" ? other?.name ?? name : name} other={other} />
                  <span className="grid gap-0.5 min-w-0 flex-1">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span className={cx("truncate text-[15px] text-ink", c.unread ? "font-[800]" : "font-[650]")} style={solo ? { color: faceInk(solo.face) } : undefined}>{name}</span>
                        {solo && <FaceMark face={solo.face} />}
                        {c.muted && <MutedMark size={14} className="inline-flex shrink-0 text-ink-3" />}
                        {c.kind === "job" && c.job_state && <StateMark state={c.job_state} size="sm" className="shrink-0" />}
                      </span>
                      {/* quiet beside the name; on the filled row a step darker, so it still reads 4.5:1 on the tint */}
                      <span className={cx("shrink-0 text-[13px] tabular-nums", on ? "text-ink-2" : c.unread ? "text-brand-ink font-bold" : "text-ink-3")}>{since(c.last?.created_at ?? c.created_at, now)}</span>
                    </span>
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={cx("truncate flex-1 text-[14px]", c.unread ? "text-ink font-medium" : "text-ink-2")}>{line}</span>
                      {c.unread > 0 && <span className={BADGE}>{c.unread} new</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </AutoList>
        {(next || paged) && (
          <nav className="flex gap-4 justify-center pt-2 text-[13px] font-semibold" aria-label="Pages">
            {paged && <Link href={keep(kind)} className="underline">← Latest</Link>}
            {next && <Link href={`${keep(kind)}${keep(kind).includes("?") ? "&" : "?"}before=${next}`} className="underline">Older conversations →</Link>}
          </nav>
        )}
      </div>
    </div>
  );
}

/** A door pinned over the conversations, drawn as one of them: a round mark in the brand's room, a title, its line. */
function Door({ href, on, icon, title, right, badge, children }: { href: string; on: boolean; icon: React.ReactNode; title: string; right?: React.ReactNode; badge?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="grid min-w-0">
      <Link href={href} scroll={false} aria-current={on ? "page" : undefined} className="ib-row flex items-center gap-3 rounded-[16px] px-3 py-3 min-w-0">
        <span aria-hidden className="grid place-items-center size-[52px] shrink-0 rounded-full bg-brand-soft text-brand-ink">{icon}</span>
        <span className="grid gap-0.5 min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2 min-w-0"><span className="truncate text-[15px] font-[700] text-ink">{title}</span>{right}</span>
          <span className="flex items-start justify-between gap-2 min-w-0"><span className="min-w-0 text-[13.5px] leading-[1.4] text-ink-2">{children}</span>{badge}</span>
        </span>
      </Link>
    </li>
  );
}

/** Which conversations show, as tabs under the search (Kirill 2026-11-27: "navigation to societies and other features are not obvious";
 *  they sat behind an "All" menu): All, the kinds with what is unread in each, Requests and Outside with what waits, then Archived. They
 *  wrap to a second line rather than scroll, so every one is in sight. */
function ViewTabs({ all, kind, archived, onRequests, onOutside, requests, outside }: { all: Row[]; kind: string; archived: boolean; onRequests: boolean; onOutside: boolean; requests: number; outside: number }) {
  const unreadOf = (k: string) => all.filter((c) => c.unread > 0 && (!k || c.kind === k)).length;
  const inList = !onRequests && !onOutside;
  const tabs: { href: string; name: string; on: boolean; n: number; says: string }[] = [
    { href: "/inbox", name: "All", on: inList && !kind && !archived, n: unreadOf(""), says: "unread" },
    ...KINDS.map(([k, name]) => ({ href: `/inbox?kind=${k}`, name, on: inList && kind === k && !archived, n: unreadOf(k), says: "unread" })),
    { href: "/inbox?view=requests", name: "Requests", on: onRequests, n: requests, says: "waiting" },
    { href: "/inbox?view=outside", name: "Outside", on: onOutside, n: outside, says: "held" },
    { href: archived ? "/inbox" : "/inbox?archived=1", name: "Archived", on: archived && inList, n: 0, says: "" },
  ];
  return (
    <nav aria-label="Views" className="flex flex-wrap gap-1.5">
      {tabs.map((t) => (
        <Link key={t.name} href={t.href} scroll={false} aria-current={t.on ? "page" : undefined}
          className={cx("shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-semibold transition-colors motion-reduce:transition-none",
            t.on ? "bg-ink text-paper" : "text-ink-2 shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:text-ink hover:bg-sunk")}>
          {t.name}
          {t.n > 0 && <span className={cx("min-w-5 h-5 px-1.5 grid place-items-center rounded-full text-[11px] font-bold tabular-nums", t.on ? "bg-paper text-ink" : "bg-brand text-[#1b1420]")}>{t.n}<span className="sr-only"> {t.says}</span></span>}
        </Link>
      ))}
    </nav>
  );
}

/** "New message" as a round control in the list's head; the form opens under it (a conversation can also start from a company's record). */
function NewMessage({ write }: { write?: { with?: string; missing?: boolean } }) {
  return (
    <details data-menu className="relative [&>summary::-webkit-details-marker]:hidden" open={!!write?.missing}>
      <summary title="New message" aria-label="New message" className={cx(iconBtn, "list-none")}><ComposeIcon /></summary>
      <div className="ib-menu absolute right-0 z-30 mt-2 w-[min(360px,calc(100vw-32px))] rounded-[20px] bg-surface border border-line p-4 grid gap-3">
        <p className="text-[15px] font-[700] text-ink">New message</p>
        <Form action="/inbox" scroll={false} data-shut="" className="grid gap-3">
          <Field label="To the company with the handle"><Input name="with" required defaultValue={write?.with ?? ""} placeholder="e.g. northwind" pattern="[a-z0-9\-]{2,40}" /></Field>
          <span className="flex items-center gap-3 flex-wrap"><Button type="submit" size="sm">Write to them</Button><Link href="/directory" className="text-[13px] underline text-ink-2">Find a company and its handle</Link></span>
        </Form>
        {write?.missing && <p className="text-[13px] text-disputed-deep">No company has the handle {write.with}. Find it on Companies; the handle is on its record, after the @.</p>}
      </div>
    </details>
  );
}
