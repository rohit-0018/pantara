// A contact's timeline (design/42 C5): notes, messages in and out on every channel, updates, life news and articles, newest first, each with
// its channel, who logged it and when. Pantara messages with their company join it by themselves.
import { KIND_NAME, CHANNEL_NAME } from "../schema";
import type { TimelineRow } from "../queries";
import { ChannelMark, ago } from "./marks";

export function Timeline({ rows, name }: { rows: TimelineRow[]; name: string }) {
  if (!rows.length) return <p className="text-[14px] text-ink-2 py-2 max-w-[56ch]">Nothing between you yet. Log a note from a call or a meeting, paste what they wrote, or write to them: it all lands here, and Pantara messages with their company arrive by themselves.</p>;
  return (
    <ol className="grid" aria-label={`Timeline with ${name}`}>
      {rows.map((e) => {
        const mine = e.direction === "out";
        return (
          <li key={e.id} className="grid grid-cols-[30px_minmax(0,1fr)] gap-3 py-3 border-t border-line first:border-t-0">
            <ChannelMark channel={e.channel} size={30} />
            <div className="grid gap-1 min-w-0">
              <p className="text-[12.5px] text-ink-3">
                <b className="text-ink-2 font-semibold">{e.kind === "message" ? (mine ? `You wrote` : `${name.split(/\s+/)[0]} wrote`) : e.kind === "reply" ? "You replied" : KIND_NAME[e.kind]}</b>
                {` on ${CHANNEL_NAME[e.channel]}`}{e.by && e.kind !== "message" ? ` · ${e.by}` : ""} · <time dateTime={new Date(e.at).toISOString()}>{ago(e.at)}</time>{e.demo ? " · demo" : ""}
              </p>
              {e.title && <b className="text-[15px] leading-snug">{e.title}</b>}
              <p className={`text-[14.5px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere] ${e.kind === "life" ? "font-[600]" : ""}`}>{e.body}</p>
              {e.url && <a href={e.url} target="_blank" rel="noreferrer" className="text-[13px] font-semibold underline underline-offset-4 text-ink-2 hover:text-ink w-fit truncate max-w-full">{e.url.replace(/^https?:\/\//, "")}</a>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
