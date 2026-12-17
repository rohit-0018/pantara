// The business memory on the project (Checklist 31: "Make it a project" carries it): what the founder said about where, money, time and
// how hands-on, each with the words it came from and the conversation it was said in. The Studio reads it on every turn.
import Link from "next/link";

export type MemoryLine = { label: string; value: string; said: string; threadId: string | null };

export function BusinessMemory({ lines }: { lines: MemoryLine[] }) {
  if (!lines.length) return <p className="text-[13px] text-ink-2">Nothing yet. Tell the Studio where the business is, the money and time you have, and how hands-on you want to be, and it keeps it here.</p>;
  return (
    <div className="grid gap-2">
      <ul className="grid gap-1.5">{lines.map((l) => (
        <li key={l.label} className="grid gap-0.5 rounded-[12px] bg-paper px-3.5 py-2.5">
          <span className="text-[12px] text-ink-3">{l.label}</span>
          <b className="text-[14px] font-semibold text-ink">{l.value}</b>
          <span className="text-[12px] text-ink-3">From: &ldquo;{l.said}&rdquo;{l.threadId && <> · <Link href={`/studio?c=${l.threadId}`} className="underline underline-offset-2">the conversation</Link></>}</span>
        </li>))}</ul>
      <p className="text-[12px] text-ink-3">To change one, tell the Studio: a later saying replaces it.</p>
    </div>
  );
}
