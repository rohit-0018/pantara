// The credits line beside a switch (Checklist 43.1, design/49): before a kind of switch has ever been on for the company, roughly how many
// credits it will use a month, against what is left (shown once: going on records it); while background AI work is paused at 80% of the
// month's credits, the pause in a sentence. Nothing otherwise. The figures come from core/switch-credits creditsLineOf; this only shows them.

export type CreditsLineProps = {
  kind: string;
  line: { name: string; monthly: number; first: boolean; left: number; allowance: number; paused: string | null } | null;
  className?: string;
};

const n = (x: number) => x.toLocaleString("en-GB");

/** What the first switch-on says, as a sentence: the line's own words and the confirm before the switch goes on. */
export function firstWords(line: NonNullable<CreditsLineProps["line"]>): string {
  if (line.monthly <= 0) return `${line.name} uses no credits.`;
  const from = line.allowance > 0 ? ` from the ${n(line.allowance)} your plan gives each month (${n(line.left)} left now)` : "";
  return `${line.name} uses about ${n(line.monthly)} credit${line.monthly === 1 ? "" : "s"} a month${from}.`;
}

/** The confirm a switch's button asks the first time only; undefined after, so later switch-ons go straight through. */
export const firstConfirm = (line: CreditsLineProps["line"]): string | undefined =>
  line?.first && line.monthly > 0 ? `${firstWords(line)} Switch it on?` : undefined;

export function CreditsLine({ kind, line, className = "" }: CreditsLineProps) {
  if (!line) return null;
  if (line.paused) return <p data-credits={kind} data-paused="" role="status" className={`text-[12.5px] text-ink-2 ${className}`}><b className="font-semibold text-ink">Paused.</b> {line.paused.replace(/^Paused: /, "")}</p>;
  if (!line.first) return null;
  return <p data-credits={kind} className={`text-[12.5px] text-ink-3 ${className}`}>{firstWords(line)}</p>;
}
