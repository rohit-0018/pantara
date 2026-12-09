// The contacts list (design/42): a row per person, their face, name and where they work, the channels they are on, the viewer's marks, and
// when you were last in touch; one waiting on a reply says so.
import Link from "next/link";
import type { ListRow } from "../queries";
import { MARK_NAME } from "../schema";
import { ChannelMark, Face, ago } from "./marks";

export function ContactRows({ rows }: { rows: ListRow[] }) {
  return (
    <ul className="crm-block !p-2 crm-list" aria-label="Contacts">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={`/contacts/${r.id}`} className="crm-row items-center !border-0 rounded-[14px] px-3 hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink">
            <Face name={r.name} size={40} />
            <span className="grid gap-0.5 min-w-0 flex-1">
              <span className="flex items-center gap-2 min-w-0 flex-wrap">
                <b className="text-[15px] truncate">{r.name}</b>
                {r.private && <span className="text-[11.5px] font-semibold rounded-full px-2 py-0.5 bg-sunk text-ink-2">Private</span>}
                {r.marks.map((m) => <span key={m} className="text-[11.5px] font-bold rounded-full px-2 py-0.5 bg-brand text-[#1b1420]">{MARK_NAME[m]}</span>)}
                {r.demo && <span className="text-[11.5px] font-semibold rounded-full px-2 py-0.5 bg-sunk text-ink-3">Demo</span>}
              </span>
              <span className="text-[13px] text-ink-2 truncate">{[r.headline, r.linked_name ?? r.org].filter(Boolean).join(" at ") || "No role or company yet"}</span>
            </span>
            <span className="hidden sm:flex items-center gap-1" aria-label={`On ${r.channels.length} ${r.channels.length === 1 ? "channel" : "channels"}`}>
              {r.linked_handle && <ChannelMark channel="pantara" size={24} title />}
              {r.channels.slice(0, 5).map((c) => <ChannelMark key={c} channel={c} size={24} title />)}
            </span>
            <span className="grid justify-items-end shrink-0 w-[96px] text-right">
              {r.last_direction === "in" ? <span className="text-[12px] font-bold rounded-full px-2 py-0.5 bg-brand text-[#1b1420]">Waiting</span> : null}
              <span className="text-[12.5px] text-ink-3">{ago(r.last_touch_at)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
