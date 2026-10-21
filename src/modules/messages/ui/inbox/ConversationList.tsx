// The left pane, read like a messenger (prototype InboxView): kind tabs with their unread counts, the search, and one row per
// conversation with its mark, name, age and latest line; an unread one is bold with its count, the open one is filled with ink.
import Link from "next/link";
import Form from "next/form";
import { cx, Chip, StateMark } from "@/ui/proto";
import { fmtDate, type Fmt } from "@/core/when";
import type { conversationsFor, searchMessages } from "../../queries";
import { since } from "./since";

export type Row = Awaited<ReturnType<typeof conversationsFor>>[number];
type Hit = Awaited<ReturnType<typeof searchMessages>>[number];

const KINDS = [["", "All"], ["direct", "People"], ["job", "Job rooms"], ["society", "Societies"]] as const;

export function titleOf(c: { kind: string; title: string | null; job_code?: string | null; others: { name: string }[] }): string {
  if (c.kind === "job") return c.title?.startsWith(`${c.job_code} · `) ? c.title.slice((c.job_code ?? "").length + 3) : c.title ?? "";
  return c.title ?? c.others.map((o) => o.name).join(", ");
}

export function ConversationList({ all, rows, kind, archived, q, hits, openId, tz, now, me, next, paged }: {
  all: Row[]; rows: Row[]; kind: string; archived: boolean; q?: string; hits: Hit[]; openId?: string; tz: Fmt; now: number; me: string;
  /** the last conversation on this page when older ones follow; `paged` when this is not the first page (P3-8) */ next?: string | null; paged?: boolean;
}) {
  const keep = (k: string) => (k ? `/inbox?kind=${k}${archived ? "&archived=1" : ""}` : archived ? "/inbox?archived=1" : "/inbox");
  const unreadOf = (k: string) => all.filter((c) => c.unread > 0 && (!k || c.kind === k)).length;
  const qs = [kind ? `kind=${kind}` : "", archived ? "archived=1" : ""].filter(Boolean).join("&");
  return (
    <div className="grid gap-3 min-w-0">
      {/* nothing to filter or search on a new account: the empty state says what goes here (26 V-49) */}
      {(all.length > 0 || archived || q) && <>
      {/* the figure on a chip is what is new in it, said so: "All 2" over ten rows read as a total (26 V-29) */}
      <nav className="flex gap-2 items-center flex-wrap" aria-label="Kind">
        {KINDS.map(([k, label]) => { const u = unreadOf(k); return <Chip key={k} href={keep(k)} active={kind === k}>{label}{u > 0 && <span className="font-medium text-[11.5px]">{u} new</span>}</Chip>; })}
        <Chip href={archived ? "/inbox" : "/inbox?archived=1"} scroll={false} tone="quiet">{archived ? "Back to inbox" : "Archived"}</Chip>
      </nav>
      <Form action="/inbox" scroll={false} className="flex gap-2">
        <input name="q" aria-label="Search your messages" defaultValue={q ?? ""} placeholder="Search your messages" maxLength={120} className="min-w-0 flex-1 h-10 rounded-full bg-surface px-4 text-[13px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand" />
        <button className="h-10 rounded-full bg-sunk px-4 text-[13px] font-semibold hover:bg-line" type="submit">Search</button>
      </Form>
      </>}
      {q && (
        <ul className="grid gap-1 text-[13px] rounded-[20px] bg-surface p-4" aria-label="Search results">
          {hits.length === 0 ? <li className="text-ink-3">Nothing matches.</li> : hits.map((h) => (
            <li key={h.id} className="min-w-0"><Link className="font-semibold hover:underline" href={`/inbox/${h.conversation_id}`}>{h.company_name}</Link> · <span className="text-ink-2 break-words">{h.body.slice(0, 120)}</span> · <span className="text-ink-3">{fmtDate(h.created_at, tz)}</span></li>
          ))}
        </ul>
      )}
      {/* a phone reads the list as part of the page, not a box scrolling inside it; a wide screen keeps it beside the pane (26 V-9) */}
      <ul className="grid gap-0.5 rounded-[20px] bg-surface p-1.5 empty:hidden lg:max-h-[calc(100dvh-220px)] lg:overflow-y-auto lg:overscroll-contain" aria-label="Conversations">
        {rows.length === 0 && all.length > 0 && <li className="px-3.5 py-3 text-[13px] text-ink-2">{archived ? "Nothing archived." : "No conversations in this view."}</li>}
        {rows.map((c) => {
          const on = c.id === openId;
          const name = titleOf(c);
          const fromMe = c.last?.company_id === me;
          const line = c.last ? `${fromMe ? "You: " : ""}${c.last.body.slice(0, 90) || "a file"}` : c.kind === "job" ? "The room is open. Say hello." : "No messages yet";
          return (
            <li key={c.id}>
              <Link href={`/inbox/${c.id}${qs ? `?${qs}` : ""}`} aria-current={on ? "page" : undefined}
                className={cx("grid grid-cols-[40px_minmax(0,1fr)] gap-3 items-center rounded-[14px] px-2.5 py-2.5 min-w-0", on ? "bg-ink text-paper" : "hover:bg-sunk")}>
                <Avatar kind={c.kind} name={c.kind === "job" ? c.others[0]?.name ?? name : name} code={c.job_code} />
                <span className="grid gap-0.5 min-w-0">
                  <span className="flex items-baseline justify-between gap-2 min-w-0">
                    <span className={cx("text-[14px] truncate", c.unread ? "font-[800]" : "font-[600]")}>
                      {c.kind === "job" && <span className="font-mono text-[11px] mr-1.5 whitespace-nowrap">{c.job_code}</span>}{name}
                    </span>
                    <span className={cx("text-[11px] tabular-nums shrink-0", c.unread && !on ? "text-brand-ink font-bold" : on ? "text-oink-2" : "text-ink-3")}>{since(c.last?.created_at ?? c.created_at, now)}</span>
                  </span>
                  <span className="flex items-center justify-between gap-2 min-w-0">
                    <span className={cx("text-[13px] truncate", on ? "text-oink-2" : c.unread ? "text-ink font-medium" : "text-ink-2")}>{line}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {c.muted && <span className="text-[11px] font-semibold" style={{ color: on ? "var(--color-oink-2)" : "var(--color-ink-3)" }}>muted</span>}
                      {c.kind === "job" && c.job_state && !on && <StateMark state={c.job_state} size="sm" />}
                      {c.unread > 0 && <span className="h-5 px-2 rounded-full bg-brand text-ink text-[11px] font-bold inline-flex items-center whitespace-nowrap">{c.unread} new</span>}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {(next || paged) && (
        <nav className="flex gap-4 justify-center text-[13px] font-semibold" aria-label="Pages">
          {paged && <Link href={keep(kind)} className="underline">← Latest</Link>}
          {next && <Link href={`${keep(kind)}${keep(kind).includes("?") ? "&" : "?"}before=${next}`} className="underline">Older conversations →</Link>}
        </nav>
      )}
    </div>
  );
}

/** A conversation's face: the other company's initials in a round avatar; a job room in the held room's square with its field letters. */
function Avatar({ kind, name, code }: { kind: string; name: string; code?: string | null }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  const s = kind === "job" ? { bg: "var(--color-held-room)", fg: "var(--color-held-deep)", r: "12px", t: code?.slice(2, 4) ?? "J" } : kind === "society" ? { bg: "var(--color-d-gr-room)", fg: "var(--color-d-gr-deep)", r: "12px", t: ini } : { bg: "var(--color-d-fe-room)", fg: "var(--color-d-fe-deep)", r: "9999px", t: ini };
  return <span aria-hidden className="w-10 h-10 grid place-items-center text-[13px] font-bold font-display shrink-0" style={{ background: s.bg, color: s.fg, borderRadius: s.r }}>{s.t}</span>;
}
