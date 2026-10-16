// The left pane (prototype InboxView): kind tabs with their unread counts, the search, and one row per conversation with its
// title, last line, kind and age; an unread one carries the brand rule and its count, the open one is filled with ink.
import Link from "next/link";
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

export function ConversationList({ all, rows, kind, archived, q, hits, openId, tz, now }: {
  all: Row[]; rows: Row[]; kind: string; archived: boolean; q?: string; hits: Hit[]; openId?: string; tz: Fmt; now: number;
}) {
  const keep = (k: string) => (k ? `/inbox?kind=${k}${archived ? "&archived=1" : ""}` : archived ? "/inbox?archived=1" : "/inbox");
  const unreadOf = (k: string) => all.filter((c) => c.unread > 0 && (!k || c.kind === k)).length;
  const qs = [kind ? `kind=${kind}` : "", archived ? "archived=1" : ""].filter(Boolean).join("&");
  return (
    <div className="grid gap-3 min-w-0">
      <nav className="flex gap-2 items-center flex-wrap" aria-label="Kind">
        {KINDS.map(([k, label]) => <Chip key={k} href={keep(k)} active={kind === k} count={unreadOf(k) || undefined}>{label}</Chip>)}
        <Chip href={archived ? "/inbox" : "/inbox?archived=1"} tone="quiet">{archived ? "Back to inbox" : "Archived"}</Chip>
      </nav>
      <form method="get" action="/inbox" className="flex gap-2">
        <input name="q" aria-label="Search your messages" defaultValue={q ?? ""} placeholder="Search your messages" maxLength={120} className="min-w-0 flex-1 h-10 rounded-full bg-surface px-4 text-[13px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand" />
        <button className="h-10 rounded-full bg-sunk px-4 text-[13px] font-semibold hover:bg-line" type="submit">Search</button>
      </form>
      {q && (
        <ul className="grid gap-1 text-[13px] rounded-[20px] bg-surface p-4" aria-label="Search results">
          {hits.length === 0 ? <li className="text-ink-3">Nothing matches.</li> : hits.map((h) => (
            <li key={h.id} className="min-w-0"><Link className="font-semibold hover:underline" href={`/inbox/${h.conversation_id}`}>{h.company_name}</Link> · <span className="text-ink-2 break-words">{h.body.slice(0, 120)}</span> · <span className="text-ink-3">{fmtDate(h.created_at, tz)}</span></li>
          ))}
        </ul>
      )}
      <div className="grid gap-1 lg:max-h-[calc(100dvh-260px)] lg:overflow-y-auto lg:overscroll-contain">
        {rows.map((c) => {
          const on = c.id === openId;
          const who = c.others.length > 3 ? `${c.others.length} people` : c.others.map((o) => o.name).join(", ");
          return (
            <Link key={c.id} href={`/inbox/${c.id}${qs ? `?${qs}` : ""}`} aria-current={on ? "page" : undefined}
              className={cx("block rounded-[20px] px-3.5 py-3 min-w-0", on ? "bg-ink text-paper" : "hover:bg-sunk")}>
              <div className="flex items-center justify-between gap-2.5 min-w-0">
                <span className="inline-flex items-center gap-2 min-w-0">
                  <KindMark kind={c.kind} name={c.others[0]?.name} />
                  <span className={cx("text-[13px] truncate", c.unread ? "font-[750]" : "font-[650]")}>
                    {c.kind === "job" && <span className="font-mono text-[11.5px] mr-1.5">{c.job_code}</span>}{titleOf(c)}
                  </span>
                </span>
                {c.unread > 0 && <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] font-semibold" style={{ color: on ? "var(--color-paper)" : "var(--color-brand-ink)" }}><span aria-hidden className="w-[3px] h-3 rounded-[2px] bg-brand" />{c.unread} new</span>}
              </div>
              <p className={cx("mt-1.5 text-[13px] truncate", on ? "text-oink-2" : "text-ink-2")}>{c.last ? c.last.body.slice(0, 80) || "a file" : "no messages yet"}</p>
              <div className={cx("mt-1.5 flex items-center justify-between gap-2 text-[11.5px]", on ? "text-oink-3" : "text-ink-3")}>
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span className="truncate">{c.kind === "job" ? "Job room" : c.kind === "society" ? "Society" : "Direct"}{who ? ` · ${who}` : ""}</span>
                  {c.kind === "job" && c.job_state && <StateMark state={c.job_state} size="sm" />}
                  {c.muted && <span className="rounded-full px-2 py-0.5 bg-sunk text-ink-2 text-[11px] font-semibold">muted</span>}
                </span>
                <span className="font-mono shrink-0">{since(c.last?.created_at ?? c.created_at, now)}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function KindMark({ kind, name }: { kind: string; name?: string }) {
  const s = kind === "job" ? { bg: "var(--color-held-room)", fg: "var(--color-held-deep)", t: "J" } : kind === "society" ? { bg: "var(--color-d-gr-room)", fg: "var(--color-d-gr-deep)", t: "S" } : { bg: "var(--color-d-fe-room)", fg: "var(--color-d-fe-deep)", t: (name ?? "?").slice(0, 1).toUpperCase() };
  return <span aria-hidden className="w-[22px] h-[22px] shrink-0 rounded-[7px] grid place-items-center text-[10.5px] font-bold" style={{ background: s.bg, color: s.fg }}>{s.t}</span>;
}
