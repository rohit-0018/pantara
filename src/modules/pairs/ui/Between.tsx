// What else the shared page carries for one of the two (pantara1 pair): the conversations the two are both in, each with its latest
// line, and the companies both have worked with. Plain rows in, drawn as the prototype's ruled list and its chips.
import Link from "next/link";
import { H } from "@/ui/proto";
import { IdentitySquare } from "@/ui/IdentitySquare";

type Said = { id: string; kind: string; title: string | null; job_code: string | null; body: string; created_at: Date; lines: number; mine: boolean };

export function SaidToEachOther({ rows, other, when }: { rows: Said[]; other: string; when: (d: Date) => string }) {
  if (!rows.length) return null;
  return (
    <section className="grid gap-3">
      <H sub="The latest line in each conversation you are both in. Only the two of you see this.">What you have said to each other</H>
      <ul className="rounded-[20px] bg-surface overflow-hidden">
        {rows.map((r) => (
          <li key={r.id} className="border-b border-line-2 last:border-b-0">
            <Link href={`/inbox/${r.id}`} className="grid gap-x-4 gap-y-1 items-baseline px-5 py-3.5 hover:bg-sunk grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[150px_minmax(0,1fr)_auto]">
              <span className="text-[11.5px] font-bold text-ink-3 whitespace-nowrap max-md:col-span-2">{r.lines} {r.lines === 1 ? "line" : "lines"} · {r.kind === "job" ? r.job_code ?? "a job room" : "direct"}</span>
              <span className="text-[13.5px] truncate"><b className="font-semibold">{r.mine ? "You" : other}:</b> {r.body}</span>
              <span className="text-[11.5px] text-ink-3 whitespace-nowrap">{when(r.created_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InCommon({ named, unlisted, other }: { named: { handle: string; name: string }[]; unlisted: number; other: string }) {
  if (!named.length && !unlisted) return null;
  return (
    <section className="grid gap-2.5 pt-5 border-t border-line">
      <H sub={`Companies you and ${other} have both worked with. Each opens the page you share with them.`}>Somebody else you have in common</H>
      <div className="flex gap-2 flex-wrap">
        {named.map((c) => (
          <Link key={c.handle} href={`/with/${c.handle}`} className="inline-flex items-center gap-2 min-h-10 pl-1.5 pr-3.5 rounded-full bg-surface text-[13px] font-semibold hover:bg-sunk">
            <IdentitySquare handle={c.handle} size={26} />{c.name}
          </Link>
        ))}
        {unlisted > 0 && <span className="inline-flex items-center min-h-10 px-3.5 rounded-full bg-sunk text-[13px] text-ink-2">{unlisted === 1 ? "and one company not in the directory" : `and ${unlisted} companies not in the directory`}</span>}
      </div>
    </section>
  );
}
