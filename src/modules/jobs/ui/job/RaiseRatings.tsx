// A raise's own panel on its page (Pantara-Capital-Tab.pdf "Viewing a raise", "Ratings", "Flat-fee rules"): the set risk warning every raise
// carries, the checked investors' ratings without their names, and the form a checked investor who opened it rates it with.
import { fmtDate, DEFAULT_FMT, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea } from "@/ui/prim";
import { H } from "@/ui/proto";
import { rateRaiseAction } from "@/app/_actions/jobs";
import type { RaiseRatings as Ratings } from "../../market-queries";
import { Card, Section } from "./parts";

const WORD: Record<string, string> = { recommend: "Recommend", neutral: "Neutral", reject: "Reject" };
const TONE: Record<string, string> = { recommend: "var(--color-verified-deep)", neutral: "var(--color-ink-2)", reject: "var(--color-disputed-deep)" };

/** The warning a raise carries wherever it is read (UK: a set warning on every raise; Pantara only lets the sides talk). */
export function RiskWarning() {
  return (
    <p role="note" className="rounded-[16px] bg-sunk px-4 py-3 text-[13px] leading-[1.5]">
      <b>Risk warning.</b> Don&apos;t invest unless you&apos;re prepared to lose all the money you invest. This is a high-risk investment and you
      are unlikely to be protected if something goes wrong. Pantara checks who raises and who reads, then lets the two sides talk: it does not
      advise on, value or recommend a raise, and investors&apos; money never passes through it.
    </p>
  );
}

export function RaiseRatings({ jobId, ratings, canRate, why, tz = DEFAULT_FMT, hue }: { jobId: string; ratings: Ratings; canRate: boolean; /** said instead of the form */ why: string | null; tz?: Fmt; hue: string }) {
  const total = ratings.recommend + ratings.neutral + ratings.reject;
  return (
    <Section id="ratings">
      <H level={2} mark={hue} sub="By checked investors who read the raise in full. A rating is shown without the investor's name, and a raise's place in Capital never follows payment.">Ratings</H>
      <Card className="grid gap-4">
        <div className="flex gap-6 flex-wrap">
          {(["recommend", "neutral", "reject"] as const).map((v) => (
            <span key={v} className="grid"><b className="font-display text-[26px] leading-none" style={{ color: TONE[v] }}>{ratings[v]}</b><span className="text-[12.5px] text-ink-3">{WORD[v]}</span></span>
          ))}
        </div>
        {total === 0 && <p className="text-[13px] text-ink-2">No ratings yet.</p>}
        {ratings.comments.length > 0 && (
          <ul className="grid gap-2.5" aria-label="What investors said">
            {ratings.comments.map((c, i) => (
              <li key={i} className="grid gap-0.5 border-t border-line pt-2.5 first:border-0 first:pt-0">
                <span className="text-[12px]"><b style={{ color: TONE[c.verdict] }}>{WORD[c.verdict] ?? c.verdict}</b><span className="text-ink-3"> · {c.mine ? "your company" : "a checked investor"} · {fmtDate(c.at, tz)}</span></span>
                <p className="text-[13.5px] whitespace-pre-wrap break-words">{c.comment}</p>
              </li>
            ))}
          </ul>
        )}
        {canRate ? (
          <ActForm action={rateRaiseAction} submit={ratings.mine ? "Change your rating" : "Rate it"} tone="dark" className="grid gap-3 border-t border-line pt-4">
            <input type="hidden" name="jobId" value={jobId} />
            <fieldset className="flex gap-2 flex-wrap">
              <legend className="text-[13px] font-semibold mb-1.5">Your rating</legend>
              {(["recommend", "neutral", "reject"] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-2 rounded-full bg-sunk px-3.5 h-9 text-[13.5px] cursor-pointer has-[:checked]:bg-ink has-[:checked]:text-surface">
                  <input type="radio" name="verdict" value={v} defaultChecked={(ratings.mine?.verdict ?? "neutral") === v} required className="sr-only" />{WORD[v]}
                </label>
              ))}
            </fieldset>
            <Field label="Why (shown without your name)"><Textarea name="comment" rows={3} maxLength={1000} required defaultValue={ratings.mine?.comment ?? ""} /></Field>
          </ActForm>
        ) : why ? <p className="text-[13px] text-ink-2 border-t border-line pt-3">{why}</p> : null}
      </Card>
    </Section>
  );
}
