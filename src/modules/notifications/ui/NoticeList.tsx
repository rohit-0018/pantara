// The notifications page as a social feed reads (user 2026-11-28: "just do it like normal social media"): New, what you have not
// opened, then Earlier, in one list; each row the rail's peek draws too (NoticeRow): who did it in bold, the message under it, how long
// ago or the date. A row opens through /n/<id>, which marks it read and follows its href.
import { fmtDate, type Fmt } from "@/core/when";
import { AutoList } from "@/ui/fx/AutoList";
import type { inbox } from "../queries";
import { CATEGORY_HUE } from "./hues";
import { NoticeRow, agoOf } from "./NoticeRow";
export { CATEGORY_HUE };

type Row = Awaited<ReturnType<typeof inbox>>[number];

export function NoticeList({ rows, tz, now }: { rows: Row[]; tz: Fmt; now: number }) {
  const many = new Set(rows.map((r) => r.company).filter(Boolean)).size > 1; // "for Dev Co" said only to someone on two companies
  const groups = [{ name: "New", rows: rows.filter((r) => !r.read_at) }, { name: "Earlier", rows: rows.filter((r) => r.read_at) }].filter((g) => g.rows.length);
  return (
    <div className="rounded-[24px] bg-surface border border-line overflow-hidden grid">
      {groups.map((g) => (
        <section key={g.name} aria-label={g.name} className="grid">
          <h2 className="px-5 pt-5 pb-2 text-[16px] font-bold text-ink border-b border-line-2">{g.name}</h2>
          <AutoList as="ul" className="grid divide-y divide-line-2">
            {g.rows.map((n) => (
              <li key={n.id}>
                <NoticeRow n={{ id: n.id, category: n.category, kind: n.kind, title: n.title, body: n.body, unread: !n.read_at, company: many ? n.company : null, when: agoOf(n.created_at, now) ?? fmtDate(n.created_at, tz) }} />
              </li>
            ))}
          </AutoList>
        </section>
      ))}
    </div>
  );
}
