// One notification, as a social feed draws it (user 2026-11-28: "pls do normal notification", "just do it like normal social media"):
// the kind's mark in a rounded square, one sentence with who did it in bold, the message under it on one line, and how long ago. Unread is
// a quiet tint and the time in the brand's ink, never a dot or a bar. The rail's peek and the page draw the same row; it opens through
// /n/<id>, which marks it read and acts as the company it is for first (26 N-2), a plain link, never prefetched.
import { Icon } from "@/ui/icons";
import { hueOf, ICON } from "./hues";
import "./notice-depth.css";

/** A job's code before its title says nothing a member reads ("J-DSAAACN · Brand illustrations" reads "Brand illustrations"). */
const CODE = /\bJ-[A-Z0-9]{5,8} · /g;
/** Who did it, when the sentence opens with them ("Tessellate Design replied to your post"). */
const ACTOR = /^(.{2,48}?) (offers|confirmed|replied|asks|invites|wrote|accepted|took|paid|sent|posted|declined|vouched|follows|followed|joined|mentioned|shared|liked|quoted|proposed|delivered|answered|asked|applied|approved|withdrew|cancelled|countered|released|disputed|opened|started|hired|wants|left)\b(.*)$/;

/** A notice's sentence split for the row: who did it (bold) and the rest. A message's "Sender: thread" reads "Sender sent a message in thread". */
export function sentenceOf(title: string, kind: string): { who: string | null; rest: string } {
  const t = title.replace(CODE, "");
  if (kind === "message.received") {
    const m = /^(.{2,60}?): (.+)$/.exec(t);
    if (m) return { who: m[1]!, rest: m[2] === "new message" ? "sent you a message" : `sent a message in ${m[2]}` };
  }
  const a = ACTOR.exec(t);
  if (a && !/^(A|An|The|Your|You|New|\d|£|\$)/.test(a[1]!)) return { who: a[1]!, rest: `${a[2]}${a[3]}` };
  return { who: null, rest: t };
}

/** How long ago, as a feed says it: now, 5m, 3h, 2d; past a week, null (the caller says the date). */
export function agoOf(at: Date | string, now: number): string | null {
  const s = Math.max(0, (now - new Date(at).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return null;
}

export type RowNotice = { id: string; category: string; kind: string; title: string; body: string | null; unread: boolean; /** how long ago, or the date */ when: string; /** the company it is for, said only where a person has more than one */ company?: string | null };

export function NoticeRow({ n, size = "md" }: { n: RowNotice; size?: "sm" | "md" }) {
  const h = hueOf(n.category);
  const icon = ICON[n.category as keyof typeof ICON];
  const { who, rest } = sentenceOf(n.title, n.kind);
  const big = size === "md";
  return (
    <a href={`/n/${n.id}`} className={`notice-row grid grid-cols-[auto_minmax(0,1fr)] gap-3 items-start ${big ? "px-5 py-4" : "px-4 py-3"} ${n.unread ? "notice-new" : ""}`}>
      <span aria-hidden className={`${big ? "size-12 rounded-[14px]" : "size-11 rounded-[13px]"} grid place-items-center shrink-0 font-bold`} style={{ background: h.room, color: h.deep }}>
        {icon ? <Icon name={icon} size={big ? 20 : 19} /> : n.category === "money" ? <span className="text-[17px]">£</span> : <Icon name="bell" size={19} />}
      </span>
      <span className="grid gap-0.5 min-w-0">
        <span className={`${big ? "text-[14.5px]" : "text-[14px]"} leading-snug [overflow-wrap:anywhere] ${n.unread ? "text-ink" : "text-ink-2"}`}>
          {who && <b className="font-bold text-ink">{who} </b>}<span className={who ? "" : n.unread ? "font-semibold" : ""}>{rest}</span>
        </span>
        {n.body && <span className={`${big ? "text-[13.5px]" : "text-[13px]"} leading-snug text-ink-2 line-clamp-1 [overflow-wrap:anywhere]`}>{n.body}</span>}
        <span className={`text-[12px] ${n.unread ? "text-brand-ink font-semibold" : "text-ink-3"}`}>{n.when}{n.company ? <span className="font-normal text-ink-3"> · for {n.company}</span> : null}</span>
      </span>
    </a>
  );
}
