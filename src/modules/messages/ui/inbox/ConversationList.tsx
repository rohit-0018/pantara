// The left pane, read like a messenger (prototype InboxView): kind tabs with their unread counts, the search, and one row per
// conversation with its mark, name, age and latest line; an unread one is bold with its count, the open one is filled with ink.
// The tabs keep to one line (People · Job rooms · Societies · Outside · Archived · Requests); no tab is "All", the active one clicked again is.
import Link from "next/link";
import Form from "next/form";
import { cx, Chip, StateMark } from "@/ui/proto";
import { fmtDate, type Fmt } from "@/core/when";
import type { conversationsFor, searchMessages } from "../../queries";
import { since } from "./since";
import { Faced } from "@/ui/FaceName";
import { CompanyMark } from "@/ui/CompanyMark";
import { MutedMark } from "./marks";
import { AutoList } from "@/ui/fx/AutoList";

export type Row = Awaited<ReturnType<typeof conversationsFor>>[number];
type Hit = Awaited<ReturnType<typeof searchMessages>>[number];

const KINDS = [["direct", "People"], ["job", "Job rooms"], ["society", "Societies"]] as const;

export function titleOf(c: { kind: string; title: string | null; job_code?: string | null; others: { name: string }[] }): string {
  if (c.kind === "job") return c.title?.startsWith(`${c.job_code} · `) ? c.title.slice((c.job_code ?? "").length + 3) : c.title ?? "";
  return c.title ?? c.others.map((o) => o.name).join(", ");
}

export function ConversationList({ all, rows, kind, archived, q, hits, openId, tz, now, me, next, paged, requests, onRequests = false, outside = 0, onOutside = false, write }: {
  all: Row[]; rows: Row[]; kind: string; archived: boolean; q?: string; hits: Hit[]; openId?: string; tz: Fmt; now: number; me: string;
  /** what waits on this company (the Requests tab's figure), and whether that view is the one open */ requests: number; onRequests?: boolean;
  /** messages held under this company's contact rule (the Outside tab's figure), and whether that view is open */ outside?: number; onOutside?: boolean;
  /** the New message door: the handle being written to, and whether no company has it */ write?: { with?: string; missing?: boolean };
  /** the last conversation on this page when older ones follow; `paged` when this is not the first page (P3-8) */ next?: string | null; paged?: boolean;
}) {
  const keep = (k: string) => (k ? `/inbox?kind=${k}${archived ? "&archived=1" : ""}` : archived ? "/inbox?archived=1" : "/inbox");
  const unreadOf = (k: string) => all.filter((c) => c.unread > 0 && (!k || c.kind === k)).length;
  const qs = [kind ? `kind=${kind}` : "", archived ? "archived=1" : ""].filter(Boolean).join("&");
  const tab = "!px-2.5 !gap-1 !text-[12.5px] shrink-0"; // six tabs on one line in the 400–440px list column
  return (
    <div className="grid gap-3 min-w-0 content-start">
      <div className="flex items-center justify-between gap-3 min-h-10">
        <h2 className="flex items-center gap-2 font-display font-[800] text-[17px] tracking-[-0.02em] text-ink"><span aria-hidden className="sec-mark" />{archived ? "Archived" : "Conversations"}</h2>
        <NewMessage write={write} />
      </div>
      {/* nothing to filter or search on a new account: the empty state says what goes here (26 V-49) */}
      {(all.length > 0 || archived || q || requests > 0 || outside > 0) && <>
      {/* the figure on a chip is what is new in it, said so: "All 2" over ten rows read as a total (26 V-29); one line, sliding sideways in its
          own box if a narrow column cannot hold it, never wrapping onto a second (walkthrough 2026-10-23) */}
      <nav className="flex gap-1 items-center flex-nowrap overflow-x-auto overscroll-x-contain [scrollbar-width:none] -mx-0.5 px-0.5 py-0.5" aria-label="Kind">
        {KINDS.map(([k, label]) => { const u = unreadOf(k); const on = !onRequests && !onOutside && kind === k; return <Chip key={k} slide="inbox-tab" className={tab} href={on ? keep("") : keep(k)} active={on}>{label}{u > 0 && <span className="font-medium text-[11px]">{u} new</span>}</Chip>; })}
        {/* held messages, read and released by you alone (Scope p8 figure 8) */}
        <Chip slide="inbox-tab" className={tab} href={onOutside ? "/inbox" : "/inbox?view=outside"} scroll={false} active={onOutside}>Outside{outside > 0 && <span className="font-medium text-[11.5px]">{outside}</span>}</Chip>
        <Chip className={tab} href={archived ? "/inbox" : "/inbox?archived=1"} scroll={false} active={archived && !onRequests && !onOutside}>Archived</Chip>
        {/* the decisions waiting on you open in the right pane, not over the conversation (prototype: requests below the thread) */}
        <Chip slide="inbox-tab" className={tab} href={onRequests ? "/inbox" : "/inbox?view=requests"} active={onRequests} tone={requests > 0 ? "brand" : undefined}>Requests{requests > 0 && <span className="font-medium text-[11.5px]">{requests}</span>}</Chip>
      </nav>
      <Form action="/inbox" scroll={false} className="flex gap-2">
        <input name="q" aria-label="Search your messages" defaultValue={q ?? ""} placeholder="Search your messages" maxLength={120} className="min-w-0 flex-1 h-10 rounded-full bg-surface px-4 text-[13px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand" />
        <button className="h-10 rounded-full bg-sunk px-4 text-[13px] font-semibold hover:bg-line" type="submit">Search</button>
      </Form>
      </>}
      {q && (
        <ul className="grid gap-1 text-[13px] rounded-[20px] bg-surface p-4" aria-label="Search results">
          {hits.length === 0 ? <li className="text-ink-3">Nothing matches.</li> : hits.map((h) => (
            <li key={h.id} className="min-w-0"><Link className="font-semibold hover:underline" href={`/inbox/${h.conversation_id}`}><Faced face={h.company_face}>{h.company_name}</Faced></Link> · <span className="text-ink-2 break-words">{h.body.slice(0, 120)}</span> · <span className="text-ink-3">{fmtDate(h.created_at, tz)}</span></li>
          ))}
        </ul>
      )}
      {/* a phone reads the list as part of the page, not a box scrolling inside it; a wide screen keeps it beside the pane (26 V-9).
          a sunk tray so each surface row-card stands apart with air between them (hamilton/uiexperiment); rows ease in, out and into place */}
      <AutoList as="ul" className="grid gap-2 rounded-[20px] bg-sunk p-2 empty:hidden lg:max-h-[calc(100dvh-220px)] lg:overflow-y-auto lg:overscroll-contain" aria-label="Conversations">
        {rows.length === 0 && all.length > 0 && <li className="px-3.5 py-3 text-[13px] text-ink-2">{archived ? "Nothing archived." : "No conversations in this view."}</li>}
        {rows.map((c) => {
          const on = c.id === openId;
          const name = titleOf(c);
          const fromMe = c.last?.company_id === me;
          const line = c.last ? `${fromMe ? "You: " : ""}${c.last.body.slice(0, 90) || "a file"}` : c.kind === "job" ? "The room is open. Say hello." : "No messages yet";
          // the house hover grammar on every row but the open one (its ink fill is the "you are here"): the rule and the ring wear
          // the kind's colour, the same colour the avatar wears, so colour means kind here as it means field on the market
          const kindHue = c.kind === "job" ? "var(--color-held)" : c.kind === "society" ? "var(--color-d-gr)" : "var(--color-d-fe)";
          return (
            <li key={c.id} className={on ? "grid min-w-0" : "mk-rowwrap grid min-w-0"}>
              {/* the open one is persimmon, the one interactive colour (hamilton/uiexperiment): a brand-tinted surface ringed and ruled
                  in the brand, like the rail's active place — not the old ink fill, which flipped to a white block in the night room */}
              <Link href={`/inbox/${c.id}${qs ? `?${qs}` : ""}`} aria-current={on ? "page" : undefined}
                style={on ? { background: "color-mix(in srgb, var(--color-brand) 20%, var(--color-surface))", boxShadow: "inset 5px 0 0 var(--color-brand), 0 0 0 1.5px color-mix(in srgb, var(--color-brand) 55%, transparent)" } : ({ "--row-hue": kindHue } as React.CSSProperties)}
                className={cx("grid grid-cols-[40px_minmax(0,1fr)] gap-3 items-center rounded-[14px] px-2.5 py-2.5 pl-4 min-w-0", on ? "text-ink" : "mk-row bg-surface")}>
                <Avatar kind={c.kind} name={c.kind === "job" ? c.others[0]?.name ?? name : name} code={c.job_code} other={c.others[0]} />
                <span className="grid gap-0.5 min-w-0">
                  <span className="flex items-baseline justify-between gap-2 min-w-0">
                    <span className={cx("text-[14px] truncate", c.unread ? "font-[800]" : "font-[600]")}>
                      {c.kind === "job" && <span className="font-mono text-[11px] mr-1.5 whitespace-nowrap">{c.job_code}</span>}{c.kind !== "job" && !c.title && c.others.length === 1 ? <Faced face={c.others[0]!.face} onDark={on}>{name}</Faced> : name}
                    </span>
                    <span className={cx("text-[11px] tabular-nums shrink-0", c.unread && !on ? "text-brand-ink font-bold" : on ? "text-oink-2" : "text-ink-3")}>{since(c.last?.created_at ?? c.created_at, now)}</span>
                  </span>
                  <span className="flex items-center justify-between gap-2 min-w-0">
                    <span className={cx("text-[13px] truncate", on ? "text-oink-2" : c.unread ? "text-ink font-medium" : "text-ink-2")}>{line}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {c.muted && <MutedMark size={13} className="inline-flex shrink-0 text-ink-3" />}
                      {c.kind === "job" && c.job_state && !on && <StateMark state={c.job_state} size="sm" />}
                      {c.unread > 0 && <span className="h-5 px-2 rounded-full bg-brand text-[#1b1420] text-[11px] font-bold inline-flex items-center whitespace-nowrap">{c.unread} new</span>}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </AutoList>
      {(next || paged) && (
        <nav className="flex gap-4 justify-center text-[13px] font-semibold" aria-label="Pages">
          {paged && <Link href={keep(kind)} className="underline">← Latest</Link>}
          {next && <Link href={`${keep(kind)}${keep(kind).includes("?") ? "&" : "?"}before=${next}`} className="underline">Older conversations →</Link>}
        </nav>
      )}
    </div>
  );
}

/** "New message" as a small control in the list's header; the form opens under it (a conversation can also start from a company's record). */
function NewMessage({ write }: { write?: { with?: string; missing?: boolean } }) {
  return (
    <details data-menu className="relative [&>summary::-webkit-details-marker]:hidden" open={!!write?.missing}>
      <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full bg-ink text-paper text-[13px] font-semibold hover:opacity-90"><span aria-hidden className="text-[15px] leading-none">+</span>New message</summary>
      <div className="absolute right-0 z-20 mt-2 w-[min(360px,calc(100vw-32px))] rounded-[20px] bg-surface border border-line p-4 grid gap-2">
        <Form action="/inbox" scroll={false} className="grid gap-2">
          <label className="grid gap-1 text-[12.5px] text-ink-2">To the company with the handle<input name="with" required defaultValue={write?.with ?? ""} placeholder="e.g. northwind" pattern="[a-z0-9\-]{2,40}" className="rounded-[10px] bg-surface border border-[#9b929f] px-3 py-2 text-[14px] text-ink w-full" /></label>
          <span className="flex items-center gap-3 flex-wrap"><button type="submit" className="rounded-full bg-ink text-paper px-4 py-2 text-[13.5px] font-semibold">Write to them</button><Link href="/directory" className="text-[12.5px] underline text-ink-2">Find a company and its handle</Link></span>
        </Form>
        {write?.missing && <p className="text-[13px] text-disputed-deep">No company has the handle {write.with}. Find it on Companies; the handle is on its record, after the @.</p>}
      </div>
    </details>
  );
}

/** A conversation's face: the company you talk to wears its own mark (its logo, else its identity square, as the market draws it),
 *  for a person-to-person thread and a job room alike; a society is a group, so it keeps a lettered stamp in its own hue. */
function Avatar({ kind, name, code, other }: { kind: string; name: string; code?: string | null; other?: { handle: string; logo?: string | null } }) {
  if ((kind === "direct" || kind === "job") && other) return <CompanyMark handle={other.handle} logo={other.logo} size={40} />;
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  const s = kind === "society" ? { bg: "var(--color-d-gr-room)", fg: "var(--color-d-gr-deep)", r: "12px", t: ini } : { bg: "var(--color-held-room)", fg: "var(--color-held-deep)", r: "12px", t: code?.slice(2, 4) ?? "J" };
  return <span aria-hidden className="w-10 h-10 grid place-items-center text-[13px] font-bold font-display shrink-0" style={{ background: s.bg, color: s.fg, borderRadius: s.r }}>{s.t}</span>;
}
