"use client";
// The rail's bell and its peek: the newest notifications by day, scrollable, All or Unread, Mark all read, and the full page a click away.
import { useEffect, useState } from "react";
import "./notice-depth.css";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { usePeek, PeekPanel } from "@/ui/Peek";
import { peekNotificationsAction, peekReadAllAction, type PeekNotice } from "@/app/_actions/notifications";
import { hueOf, ICON } from "./hues";
import { AutoList } from "@/ui/fx/AutoList";

function Mark({ category }: { category: string }) {
  const h = hueOf(category); const icon = ICON[category as keyof typeof ICON];
  return <span aria-hidden className="w-8 h-8 rounded-[10px] grid place-items-center text-[13px] font-bold shrink-0" style={{ background: h.room, color: h.deep }}>{icon ? <Icon name={icon} size={15} /> : category === "money" ? "£" : "•"}</span>;
}

export function NotificationsPeek({ unread }: { unread: number }) {
  const { open, bottom, anchor, panel, toggle, hover } = usePeek();
  const router = useRouter();
  const [rows, setRows] = useState<PeekNotice[] | null>(null);
  const [only, setOnly] = useState(false);
  const [marking, setMarking] = useState(false);
  useEffect(() => { if (open) peekNotificationsAction().then(setRows, () => setRows([])); }, [open]);
  const left = rows ? rows.filter((r) => r.unread).length : unread;
  const shown = (rows ?? []).filter((r) => !only || r.unread);
  const days: { day: string; rows: PeekNotice[] }[] = [];
  for (const r of shown) { const last = days.at(-1); if (last?.day === r.day) last.rows.push(r); else days.push({ day: r.day, rows: [r] }); }
  const readAll = async () => {
    setMarking(true);
    const o = await peekReadAllAction().catch(() => null);
    setMarking(false);
    if (o?.ok) { setRows((rs) => rs?.map((r) => ({ ...r, unread: false })) ?? rs); router.refresh(); }
  };

  return (
    <div ref={anchor} {...hover}>
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls="notifications-peek" aria-label={`Notifications, ${unread} unread`}
        className={`relative flex flex-col items-center w-14 py-2 rounded-[14px] text-ink-3 hover:text-ink hover:bg-sunk transition-colors ${open ? "bg-sunk text-ink" : ""}`}>
        <span className={unread > 0 ? "motion-safe:animate-[bell-nudge_2.4s_ease-in-out_1]" : ""}><Icon name="bell" /></span>
        {unread > 0 && <span className="absolute top-1 right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-[#1b1420] text-[10px] font-bold grid place-items-center ring-2 ring-paper tabular-nums">{unread > 99 ? "99+" : unread}</span>}
      </button>
      <PeekPanel id="notifications-peek" label="Notifications" open={open} bottom={bottom} panelRef={panel} hover={hover} width={380}>
        <div className="px-4 pt-4 pb-2 grid gap-3 border-b border-line">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">Notifications</h2>
            {left > 0 && <span className="rounded-full bg-brand text-[#1b1420] px-2 py-0.5 text-[11px] font-bold tabular-nums">{left} new</span>}
            <a href="/settings#notifications" aria-label="Notification settings" title="Notification settings" className="ml-auto w-8 h-8 grid place-items-center rounded-full text-ink-3 hover:text-ink hover:bg-sunk"><Icon name="sliders" size={15} /></a>
          </div>
          <div className="flex items-center gap-1">
            {[["All", false], ["Unread", true]].map(([label, v]) => (
              <button key={String(label)} type="button" onClick={() => setOnly(v as boolean)} aria-pressed={only === v}
                className={`h-7 px-3 rounded-full text-[12.5px] font-semibold ${only === v ? "bg-ink text-paper" : "text-ink-2 hover:bg-sunk"}`}>{label}</button>
            ))}
            {left > 0 && <button type="button" onClick={() => void readAll()} disabled={marking} className="ml-auto text-[12.5px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2 disabled:opacity-50">{marking ? "Marking…" : "Mark all read"}</button>}
          </div>
        </div>
        <div role="region" aria-label="Your notifications, scrollable" tabIndex={0} className="max-h-[min(460px,62vh)] overflow-y-auto overscroll-contain [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-brand">
          {!rows && <ul aria-label="Loading" className="p-3 grid gap-2">{[0, 1, 2, 3].map((i) => <li key={i} className="h-14 rounded-[12px] bg-sunk motion-safe:animate-pulse" />)}</ul>}
          {rows && shown.length === 0 && (
            <div className="px-6 py-10 grid justify-items-center gap-2 text-center">
              <span aria-hidden className="w-11 h-11 rounded-full bg-sunk grid place-items-center text-ink-3"><Icon name="bell" size={18} /></span>
              <p className="text-[13.5px] font-semibold text-ink">{only ? "You're all caught up" : "No notifications yet"}</p>
              <p className="text-[12.5px] text-ink-3 max-w-[260px]">When somebody takes your job, writes to you or pays you, it shows here.</p>
            </div>
          )}
          {days.map((d) => (
            <section key={d.day} aria-label={d.day}>
              <h3 className="sticky top-0 z-10 bg-surface/95 backdrop-blur px-4 pt-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-3">{d.day}</h3>
              <AutoList as="ul" className="px-2 pb-1 grid gap-0.5">
                {d.rows.map((n) => (
                  <li key={n.id}>
                    {/* through /n/<id>: marks it read and acts as the notice's company first; a plain link, never prefetched */}
                    <a href={`/n/${n.id}`} className={`relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-[12px] px-2.5 py-2.5 hover:bg-sunk ${n.unread ? "bg-brand-soft/40" : ""}`}>
                      <Mark category={n.category} />
                      <span className={`grid gap-0.5 min-w-0 ${n.unread ? "pr-4" : ""}`}>
                        <span className={`text-[13px] leading-snug [overflow-wrap:anywhere] ${n.unread ? "font-[700] text-ink" : "font-medium text-ink-2"}`}>{n.title}</span>
                        {n.body && <span className="text-[12.5px] text-ink-2 leading-snug line-clamp-2 [overflow-wrap:anywhere]">{n.body}</span>}
                        <span className="text-[11px] text-ink-3"><span className="font-semibold" style={{ color: hueOf(n.category).deep }}>{n.label}</span>{n.company && <> · for {n.company}</>} · {n.time}</span>
                      </span>
                      {n.unread && <span aria-label="unread" className="dot-pulse absolute right-2.5 top-3 w-[3px] h-[12px] rounded-[2px] bg-brand" />}
                    </a>
                  </li>
                ))}
              </AutoList>
            </section>
          ))}
        </div>
        <a href="/notifications" className="flex items-center justify-center gap-1.5 border-t border-line px-4 py-3 text-[13px] font-semibold text-ink hover:bg-sunk">See all notifications <Icon name="arrow" size={14} /></a>
      </PeekPanel>
    </div>
  );
}
