// The Plans page's questions (Faq), answered from what the page already reads: the plan rows, the price list and the fee, so an answer
// moves when a plan or a price does. Plain words, and nothing the page does not do. 2026-12-03 (client: "in faq show the useful questions"):
// what people ask before paying, in order: paying, six months, changing or cancelling, what Operator and House add, credits, the held
// money, the fee, who may take an investor plan, and whether money buys a better place.
import { fmt } from "@/core/money";
import { feePct, type PlanRow } from "./types";
import { leadPerks } from "./perks";
import type { creditUse } from "../queries";

const n = (v: number) => v.toLocaleString("en-GB");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** An investor plan as the page reads it: its name and the largest raise it reads (none: every raise). */
type InvestorPlan = { code: string; name: string; currency: string; raise_cap_minor: bigint | null };

/** The group a question is shown in (2026-12-08): paying for a plan, what a plan gives, and what is the same on every plan. */
export type QuestionTopic = "pay" | "get" | "same";
export type Question = { q: string; a: string; topic: QuestionTopic };

export function questionsOf(all: PlanRow[], use: Pick<Awaited<ReturnType<typeof creditUse>>, "prices">, investors: InvestorPlan[] = []): Question[] {
  const cost = (kind: string) => use.prices.find((p) => p.kind === kind)?.credits ?? 0;
  const costs = ([["a question", cost("answer")], ["a cut", cost("decompose")], ["a full piece by Pantara AI", cost("ai_work_std")]] as const)
    .filter(([, c]) => c > 0).map(([what, c], i) => (i === 0 ? `${what} costs ${n(c)}` : `${what} ${n(c)}`));
  const grants = all.map((p) => (p.credits_monthly > 0 ? `${p.name} adds ${n(p.credits_monthly)} a month` : p.credits_once > 0 ? `${p.name} starts with ${n(p.credits_once)}` : null)).filter((g): g is string => !!g);
  const six = all.map((p) => (p.six_months_minor !== null && p.monthly_minor > 0n && p.monthly_minor * 6n > p.six_months_minor ? { p, s: p.monthly_minor * 6n - p.six_months_minor } : null))
    .filter((x): x is { p: PlanRow; s: bigint } => !!x).sort((a, z) => (z.s > a.s ? 1 : -1))[0];
  // what a plan adds over the one below it, its first four lines, read as one sentence
  const adds = (code: string) => {
    const at = all.findIndex((p) => p.code === code);
    if (at < 1) return null;
    // each line as it reads inside a sentence: lower case unless a name leads it, its own comma and ampersand said in words
    const lines = leadPerks(all[at]!, all[at - 1]!).slice(0, 4)
      .map((l) => l.replace(", with ", " with ").replace(" & ", " and "))
      .map((l) => (/^[A-Z][a-z]/.test(l) && !/^(The|Pantara|Capital)\b/.test(l) ? l.charAt(0).toLowerCase() + l.slice(1) : l));
    return lines.length ? { name: all[at]!.name, said: list(lines) } : null;
  };
  const operator = adds("operator"), house = adds("house");
  const capped = investors.find((p) => p.raise_cap_minor !== null), every = investors.find((p) => p.raise_cap_minor === null);
  const out: Question[] = [
    { topic: "pay", q: "How do I pay?", a: "Choose a plan and the page tells you how: by card from a link, or by bank transfer quoting a reference. The plan starts when the payment arrives." },
    ...(six ? [{ topic: "pay" as const, q: "Is six months cheaper?", a: `Yes. Paying for six months at once costs less than six single months: ${fmt(six.s, six.p.currency)} less on ${six.p.name}.` }] : []),
    { topic: "pay", q: "Can I change or cancel my plan?", a: "Yes, an owner does it from this page. A move up starts when its payment arrives. Cancelling keeps the plan until the end of the month you paid for; then you are on Free and nothing more is charged." },
    ...(operator ? [{ topic: "get" as const, q: `What does ${operator.name} add?`, a: `Over the plan below it: ${operator.said}.` }] : []),
    ...(house ? [{ topic: "get" as const, q: `What does ${house.name} add?`, a: `Over ${operator?.name ?? "the plan below it"}: ${house.said}.` }] : []),
    ...(costs.length ? [{ topic: "get" as const, q: "What are AI credits?", a: `Pantara AI and the Studio spend them: ${list(costs)}.${grants.length ? ` ${list(grants)}.` : ""}` }] : []),
    { topic: "same", q: "Is the money for work held on every plan?", a: "Yes. On every plan the money for a job waits in a hold until both sides tick it done, then it is paid." },
    { topic: "same", q: "Is there a fee on work?", a: `Every plan pays the same fee on work you post and pay for: ${all[0] ? feePct(all[0]) : ""}. You pay it on top of the price and the worker keeps the whole price; a small job pays the 5 at least, so a job priced 20 costs 25 in all.` },
    ...(capped && every ? [{ topic: "get" as const, q: "Who can take an investor plan?", a: `A company that has passed the investor check, reviewed by a person at Pantara for free. ${capped.name} reads raises up to ${fmt(capped.raise_cap_minor!, capped.currency).replace(/\.00$/, "")}; ${every.name} reads every raise. Your company's own plan stays as it is.` }] : []),
    { topic: "same", q: "Does a plan move me up the Market?", a: "No. No plan moves a score, a search result or the order of the Market. Every plan posts, takes, is paid and is found the same way." },
  ];
  return out;
}
