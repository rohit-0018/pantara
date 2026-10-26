// The notifications as a feed of days: each one a row with its category's mark, bold with a brand tick while unread, the line that
// says what happened, and the time. An unread row opens through the read act, which marks it read and follows its href.
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { cx, Unbroken } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { readAction } from "@/app/_actions/notifications";
import { stateWord } from "@/ui/labels";
import { Faced } from "@/ui/FaceName";
import type { inbox } from "../queries";

type Row = Awaited<ReturnType<typeof inbox>>[number];

const tok = (k: string) => ({ room: `var(--color-${k}-room)`, deep: `var(--color-${k}-deep)`, solid: `var(--color-${k})` });
export const CATEGORY_HUE: Record<string, { room: string; deep: string; solid: string }> = {
  jobs: tok("d-pr"), money: tok("verified"), messages: tok("d-fe"), vouches: tok("d-cp"), societies: tok("d-gr"),
  projects: tok("d-le"), security: tok("disputed"), system: tok("open"), prices: tok("d-sc"), records: tok("verified"), ops: tok("disputed"), network: tok("d-in"), wire: tok("d-sc"),
};
const hueOf = (c: string) => CATEGORY_HUE[c] ?? tok("open");
const ICON = { jobs: "work", messages: "inbox", vouches: "check", societies: "all", projects: "work", security: "bell", system: "bell", prices: "bell", records: "check", ops: "bell", network: "all", wire: "wire" } as const;

function Mark({ category }: { category: string }) {
  const h = hueOf(category);
  const icon = ICON[category as keyof typeof ICON];
  return <span aria-hidden className="w-9 h-9 rounded-[10px] grid place-items-center text-[15px] font-bold shrink-0" style={{ background: h.room, color: h.deep }}>{icon ? <Icon name={icon} size={17} /> : category === "money" ? "£" : "•"}</span>;
}

/** Today, Yesterday, or the date, in the member's zone. */
function dayOf(at: Date | string, tz: Fmt, now: number): string {
  const d = fmtDate(at, tz);
  if (d === fmtDate(now, tz)) return "Today";
  if (d === fmtDate(now - 86400_000, tz)) return "Yesterday";
  return d;
}

export function NoticeList({ rows, tz, now }: { rows: Row[]; tz: Fmt; now: number }) {
  const days: { label: string; rows: Row[] }[] = [];
  for (const r of rows) {
    const label = dayOf(r.created_at, tz, now);
    const last = days[days.length - 1];
    if (last?.label === label) last.rows.push(r); else days.push({ label, rows: [r] });
  }
  return (
    <div className="grid gap-6">
      {days.map((d) => (
        <section key={d.label} aria-label={d.label} className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.17em] text-ink-3">{d.label}</h2>
            <span className="font-mono text-[11px] text-ink-3">{d.rows.length}</span>
          </div>
          <ul className="rounded-[20px] bg-surface overflow-hidden divide-y divide-line-2">
            {d.rows.map((n) => <li key={n.id}><Notice n={n} tz={tz} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Notice({ n, tz }: { n: Row; tz: Fmt }) {
  const h = hueOf(n.category);
  const unread = !n.read_at;
  const time = fmtDateTime(n.created_at, tz).split(", ").pop();
  const body = (
    <>
      <Mark category={n.category} />
      <span className="grid gap-0.5 min-w-0">
        <span className={cx("text-[14px] leading-snug [overflow-wrap:anywhere]", unread ? "font-[750] text-ink" : "font-medium text-ink-2")}><Unbroken text={n.title} /></span>
        {n.body && <span className="text-[13px] text-ink-2 leading-snug line-clamp-2 [overflow-wrap:anywhere]"><Unbroken text={n.body} /></span>}
        <span className="text-[11.5px] text-ink-3"><span className="font-semibold" style={{ color: h.deep }}>{stateWord("category", n.category)}</span>{n.company && <> · for <span className="font-semibold text-ink-2"><Faced face={n.company_face}>{n.company}</Faced></span></>} · <time dateTime={new Date(n.created_at).toISOString()}>{time}</time></span>
      </span>
    </>
  );
  const row = "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-center px-4 md:px-5 py-3.5";
  // through /n/<id>, which acts as the notice's company first (26 N-2); a plain link, never prefetched, since opening it switches company
  if (!unread) return <a href={`/n/${n.id}`} className={cx(row, "hover:bg-paper")}>{body}<span aria-hidden className="text-ink-3 text-[15px]">→</span></a>;
  return (
    <div className={cx(row, "bg-brand-soft/40")} style={{ boxShadow: "inset 3px 0 0 var(--color-brand)" }}>
      {body}
      <ActForm action={readAction} submit="Open" tone="line" className="[&>div]:mt-0 [&_p:empty]:hidden [&_button]:px-4 [&_button]:py-1.5 [&_button]:text-[13px] [&_button]:bg-surface"><input type="hidden" name="id" value={n.id} /></ActForm>
    </div>
  );
}
