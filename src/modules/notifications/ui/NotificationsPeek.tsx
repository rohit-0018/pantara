"use client";
// The rail's bell and its peek, as a social feed's notifications read (user 2026-11-28: "pls do normal notification", "just do it like
// normal social media"): All or Unread as tabs, Mark all read, then New (what you have not opened) and Earlier, one row each (NoticeRow:
// who did it in bold, the message under it, how long ago), and the full page a click away.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { usePeek, PeekPanel } from "@/ui/Peek";
import { peekNotificationsAction, peekReadAllAction, type PeekNotice } from "@/app/_actions/notifications";
import { NoticeRow, agoOf } from "./NoticeRow";
import { AutoList } from "@/ui/fx/AutoList";

export function NotificationsPeek({ unread }: { unread: number }) {
  const { open, bottom, anchor, panel, toggle, hover } = usePeek();
  const router = useRouter();
  const [rows, setRows] = useState<PeekNotice[] | null>(null);
  const [now, setNow] = useState(0);
  const [only, setOnly] = useState(false);
  const [marking, setMarking] = useState(false);
  useEffect(() => { if (open) peekNotificationsAction().then((r) => { setRows(r); setNow(Date.now()); }, () => setRows([])); }, [open]);
  const left = rows ? rows.filter((r) => r.unread).length : unread;
  const shown = (rows ?? []).filter((r) => !only || r.unread);
  const many = new Set((rows ?? []).map((r) => r.company).filter(Boolean)).size > 1; // "for Dev Co" said only to someone on two companies
  const groups = [{ name: "New", rows: shown.filter((r) => r.unread) }, { name: "Earlier", rows: shown.filter((r) => !r.unread) }].filter((g) => g.rows.length);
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
      <PeekPanel id="notifications-peek" label="Notifications" open={open} bottom={bottom} panelRef={panel} hover={hover} width={400}>
        <div className="px-4 pt-4 grid gap-2 border-b border-line">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-[800] text-[20px] tracking-[-0.02em] text-ink">Notifications</h2>
            <a href="/settings#notifications" aria-label="Notification settings" title="Notification settings" className="ml-auto w-8 h-8 grid place-items-center rounded-full text-ink-3 hover:text-ink hover:bg-sunk"><Icon name="sliders" size={15} /></a>
          </div>
          <div className="flex items-end gap-5">
            {([["All", false], ["Unread", true]] as const).map(([label, v]) => (
              <button key={label} type="button" onClick={() => setOnly(v)} aria-pressed={only === v}
                className={`relative pb-2.5 text-[14px] font-semibold cursor-pointer transition-colors ${only === v ? "text-ink" : "text-ink-3 hover:text-ink"}`}>
                {label}{label === "Unread" && left > 0 && <span className="ml-1.5 tabular-nums text-brand-ink">{left}</span>}
                {only === v && <span aria-hidden className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-ink" />}
              </button>
            ))}
            {left > 0 && <button type="button" onClick={() => void readAll()} disabled={marking} className="ml-auto pb-2.5 text-[13px] font-semibold text-ink-2 hover:text-ink cursor-pointer disabled:opacity-50">{marking ? "Marking…" : "Mark all read"}</button>}
          </div>
        </div>
        <div role="region" aria-label="Your notifications, scrollable" tabIndex={0} className="max-h-[min(500px,66vh)] overflow-y-auto overscroll-contain [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-brand">
          {!rows && <ul aria-label="Loading" className="p-3 grid gap-2">{[0, 1, 2, 3].map((i) => <li key={i} className="h-16 rounded-[16px] bg-sunk motion-safe:animate-pulse" />)}</ul>}
          {rows && shown.length === 0 && (
            <div className="px-6 py-10 grid justify-items-center gap-2 text-center">
              <span aria-hidden className="w-11 h-11 rounded-[13px] bg-sunk grid place-items-center text-ink-3"><Icon name="bell" size={18} /></span>
              <p className="text-[13.5px] font-semibold text-ink">{only ? "You're all caught up" : "No notifications yet"}</p>
              <p className="text-[12.5px] text-ink-3 max-w-[260px]">When somebody takes your job, writes to you or pays you, it shows here.</p>
            </div>
          )}
          {groups.map((g) => (
            <section key={g.name} aria-label={g.name}>
              <h3 className="sticky top-0 z-10 bg-surface px-4 pt-3 pb-2 text-[14px] font-bold text-ink border-b border-line-2">{g.name}</h3>
              <AutoList as="ul" className="grid divide-y divide-line-2">
                {g.rows.map((n) => <li key={n.id}><NoticeRow size="sm" n={{ ...n, when: (now && agoOf(n.at, now)) || n.day, company: many ? n.company : null }} /></li>)}
              </AutoList>
            </section>
          ))}
        </div>
        <a href="/notifications" className="flex items-center justify-center gap-1.5 border-t border-line px-4 py-3 text-[13.5px] font-semibold text-ink hover:bg-sunk">See all notifications <Icon name="arrow" size={14} /></a>
      </PeekPanel>
    </div>
  );
}
