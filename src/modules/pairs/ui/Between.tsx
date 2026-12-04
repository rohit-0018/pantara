// What else the shared page carries for one of the two (pantara1 pair): the conversations the two are both in, each with its latest
// line, and the companies both have worked with. Since 2026-12-04 two cards of the page's right column (the owner: "this entire page is a
// mess"), each a row per item, as the record's right column draws its own.
import Link from "next/link";
import { IdentitySquare } from "@/ui/IdentitySquare";

type Said = { id: string; kind: string; title: string | null; job_code: string | null; body: string; created_at: Date; lines: number; mine: boolean };

export function SaidToEachOther({ rows, other, when }: { rows: Said[]; other: string; when: (d: Date) => string }) {
  if (!rows.length) return null;
  return (
    <section className="pair-card" aria-labelledby="pair-said">
      <h2 id="pair-said" className="pair-card-h">Messages</h2>
      <ul className="grid -mx-2">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/inbox/${r.id}`} className="grid gap-1 rounded-[12px] px-2 py-2.5 hover:bg-sunk">
              <span className="flex items-baseline justify-between gap-2 text-[11.5px] text-ink-3"><span className="font-semibold whitespace-nowrap">{r.lines} {r.lines === 1 ? "line" : "lines"} · {r.kind === "job" ? r.job_code ?? "a job room" : "direct"}</span><span className="whitespace-nowrap">{when(r.created_at)}</span></span>
              <span className="text-[13.5px] leading-[1.45] text-ink line-clamp-3"><b className="font-semibold">{r.mine ? "You" : other}:</b> {r.body}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InCommon({ named, unlisted }: { named: { handle: string; name: string }[]; unlisted: number; other?: string }) {
  if (!named.length && !unlisted) return null;
  return (
    <section className="pair-card" aria-labelledby="pair-common">
      <h2 id="pair-common" className="pair-card-h">In common <span className="text-ink-3 font-semibold tabular-nums">{named.length + unlisted}</span></h2>
      <ul className="grid -mx-2">
        {named.map((c) => (
          <li key={c.handle}>
            <Link href={`/with/${c.handle}`} className="flex items-center gap-3 rounded-[12px] px-2 py-2 text-[14px] font-semibold text-ink hover:bg-sunk min-w-0">
              <IdentitySquare handle={c.handle} size={28} /><span className="truncate">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {unlisted > 0 && <p className="text-[12.5px] text-ink-3">{named.length ? "and " : ""}{unlisted === 1 ? "one company not in the directory" : `${unlisted} companies not in the directory`}</p>}
    </section>
  );
}
