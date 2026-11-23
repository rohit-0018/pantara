// What every page says when Postgres does not answer: in words, with a code that finds the line in the server log. The fault row
// itself cannot be written while the database is away, so recordFault logs it under the same code (G.md D6).
import { recordFault } from "@/core/faults";

export async function dbDownCode(e: unknown, route: string): Promise<string> {
  return recordFault({ route, message: `database did not answer: ${e instanceof Error ? e.message : String(e)}`, stack: e instanceof Error ? (e.stack ?? null) : null });
}

/** No session, no member names, no raw error: the page cannot tell who is looking while the database is away. */
export function DbDown({ code }: { code: string }) {
  return (
    <div className="max-w-[560px] mx-auto mt-10">
      <p className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">This page did not load</p>
      <h1 className="font-display font-[800] text-[28px] tracking-[-0.03em] mt-2">The database did not answer</h1>
      <p className="text-[14px] text-ink-2 mt-3">Pantara cannot read or save anything until it does. Nothing you did was lost. Try again in a minute.</p>
      <p className="text-[13px] mt-3">If it keeps happening, tell support and quote <span className="font-mono font-semibold whitespace-nowrap">{code}</span>.</p>
      {/* a plain link: a full load, so the next try reads the session afresh */}
      <p className="mt-5"><a href="" className="rounded-full bg-brand text-[#1b1420] px-5 py-2.5 text-[14px] font-semibold inline-block">Try again</a></p>
    </div>
  );
}
