// The Plans page's questions (Faq), answered from what the page already reads: the plan rows, the price list and the fee, so an answer
// moves when a plan or a price does. Plain words, and nothing the page does not do.
import { fmt } from "@/core/money";
import { feePct, type PlanRow } from "./types";
import type { creditUse } from "../queries";

const n = (v: number) => v.toLocaleString("en-GB");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export function questionsOf(all: PlanRow[], use: Awaited<ReturnType<typeof creditUse>>): { q: string; a: string }[] {
  const cost = (kind: string) => use.prices.find((p) => p.kind === kind)?.credits ?? 0;
  const costs = ([["a question", cost("answer")], ["a cut", cost("decompose")], ["a full piece by Pantara AI", cost("ai_work_std")]] as const)
    .filter(([, c]) => c > 0).map(([what, c], i) => (i === 0 ? `${what} costs ${n(c)}` : `${what} ${n(c)}`));
  const grants = all.map((p) => (p.credits_monthly > 0 ? `${p.name} adds ${n(p.credits_monthly)} a month` : p.credits_once > 0 ? `${p.name} starts with ${n(p.credits_once)}` : null)).filter((g): g is string => !!g);
  const six = all.map((p) => (p.six_months_minor !== null && p.monthly_minor > 0n && p.monthly_minor * 6n > p.six_months_minor ? { p, s: p.monthly_minor * 6n - p.six_months_minor } : null))
    .filter((x): x is { p: PlanRow; s: bigint } => !!x).sort((a, z) => (z.s > a.s ? 1 : -1))[0];
  return [
    { q: "How do I pay?", a: "Choose a plan and the page tells you how: by card from a link, or by bank transfer quoting a reference. The plan starts when the payment arrives." },
    ...(six ? [{ q: "Is six months cheaper?", a: `Yes. Paying for six months at once costs less than six single months: ${fmt(six.s, six.p.currency)} less on ${six.p.name}.` }] : []),
    { q: "Can I cancel?", a: "Yes. An owner cancels from this page. You keep the plan until the end of the month you paid for; then you are on Free and nothing more is charged." },
    ...(costs.length ? [{ q: "What are AI credits?", a: `Pantara AI and the Studio spend them: ${list(costs)}.${grants.length ? ` ${list(grants)}.` : ""}` }] : []),
    { q: "Is there a fee on work?", a: `Every plan pays the same fee on work you post and pay for: ${all[0] ? feePct(all[0]) : ""}.` },
    { q: "Does a plan move me up the Market?", a: "No. No plan moves a score, a search result or the order of the Market. Every plan posts, takes, is paid and is found the same way." },
  ];
}
