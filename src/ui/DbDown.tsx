// What every page says when Postgres does not answer: in words, with a code that finds the line in the server log. The fault row
// itself cannot be written while the database is away, so recordFault logs it under the same code (G.md D6).
import { recordFault } from "@/core/faults";
import { ButtonLink } from "./prim";
import { BrandMark } from "./brand/BrandMark";

export async function dbDownCode(e: unknown, route: string): Promise<string> {
  return recordFault({ route, message: `database did not answer: ${e instanceof Error ? e.message : String(e)}`, stack: e instanceof Error ? (e.stack ?? null) : null });
}

const CHIP = "inline-flex items-center gap-1.5 rounded-full bg-sunk px-3 py-1 text-[12.5px] font-semibold text-ink-2";

/** No session, no member names, no raw error: the page cannot tell who is looking while the database is away. The mark stands over it with
 *  its green square knocked out of its slot, as on the error page (Kirill 2026-12-08); the two sentences it had are chips. */
export function DbDown({ code }: { code: string }) {
  return (
    <div className="max-w-[560px] mx-auto mt-10 rounded-[22px] bg-surface p-6 md:p-8 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <BrandMark moment="lost" size={64} />
      <p className="text-[12.5px] font-semibold text-ink-3 mt-5">This page did not load</p>
      <h1 className="font-display font-[800] text-[28px] leading-[1.1] tracking-[-0.03em] mt-1.5">The database did not answer</h1>
      <div className="mt-4 flex gap-2 flex-wrap">
        <span className={CHIP}>Nothing you did was lost</span>
        <span className={CHIP}>Code <span className="font-mono text-ink whitespace-nowrap">{code}</span></span>
      </div>
      {/* a plain link: a full load, so the next try reads the session afresh */}
      <div className="mt-6"><ButtonLink href="" plain>Try again</ButtonLink></div>
    </div>
  );
}
