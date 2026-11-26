// The badges a company wears beside its name on the Wire, as the record names them: Verified (its identity checks passed), its plan when it
// is House or Operator (the record's PlanBadge), the accredited raiser, and the investor's silver or gold (Capital Tab "Badges"). In a line
// of text each is a small mark that says its name to a screen reader and on a pause; where there is room (the name's peek) each is named.
import { Icon } from "@/ui/icons";
import { PlanBadge } from "@/ui/PlanBadge";

export type Badges = { verified: boolean; plan: { code: string; name: string } | null; raiser: boolean; investor: "silver" | "gold" | null };

type One = { id: string; name: string; says: string; cls: string; mark: React.ReactNode };

const RISE = <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m3 17 6-6 4 4 8-8" /><path d="M14 7h7v7" /></svg>;
const GOLD = "bg-[color-mix(in_srgb,var(--color-gold)_18%,var(--color-surface))] text-gold-ink shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-gold)_45%,transparent)]";
const SILVER = "bg-[color-mix(in_srgb,var(--color-iron-lit)_24%,var(--color-surface))] text-iron-ink shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-iron-lit)_60%,transparent)]";

/** The verified seal: a rosette in the verified green with a tick through it, X's mark in the house colour. */
export function Seal({ size = 17 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className="shrink-0">
      <path className="fill-verified" d="M12 1.8l2.6 2.3 3.4-.5.9 3.3 3.1 1.6-1.4 3.2 1.4 3.2-3.1 1.6-.9 3.3-3.4-.5L12 22.2l-2.6-2.3-3.4.5-.9-3.3-3.1-1.6 1.4-3.2-1.4-3.2 3.1-1.6.9-3.3 3.4.5z" />
      <path d="m8.2 12.3 2.5 2.4 5-5.3" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function badgesOf(b: Badges): One[] {
  const out: One[] = [];
  if (b.verified) out.push({ id: "verified", name: "Verified", says: "Verified: its identity checks passed", cls: "", mark: <Seal /> });
  if (b.plan) out.push({ id: "plan", name: b.plan.name, says: `On the ${b.plan.name} plan`, cls: b.plan.code === "house" ? "house-badge" : "plan-badge-operator", mark: <Icon name={b.plan.code === "house" ? "crown" : "bolt"} size={11} /> });
  if (b.raiser) out.push({ id: "raiser", name: "Accredited raiser", says: "Accredited raiser: closed a raise, shown by its filing", cls: GOLD, mark: RISE });
  if (b.investor) out.push({ id: "investor", name: b.investor === "gold" ? "Investor Pro" : "Investor", says: `${b.investor === "gold" ? "Investor Pro" : "Investor"}: its investor check passed`, cls: b.investor === "gold" ? GOLD : SILVER, mark: <Icon name="shield" size={11} /> });
  return out;
}

export const hasBadges = (b: Badges) => b.verified || !!b.plan || b.raiser || !!b.investor;

/** The marks in a line of text, after the name: each one a small round stamp, named on a pause and to a screen reader. */
export function BadgeMarks({ b }: { b: Badges }) {
  const all = badgesOf(b);
  if (!all.length) return null;
  return (
    <span className="wire-badges inline-flex items-center gap-1 self-center">
      {all.map((x) => (
        <span key={x.id} role="img" aria-label={x.says} title={x.says}
          className={`wire-badge relative grid place-items-center size-[18px] rounded-full overflow-hidden shrink-0 ${x.id === "verified" ? "" : x.cls}`}>{x.mark}</span>
      ))}
    </span>
  );
}

/** The same badges, each named: the plan as the record draws it, the others as pills of the same size. */
export function BadgePills({ b }: { b: Badges }) {
  return (
    <>
      {badgesOf(b).map((x) => x.id === "plan" && b.plan ? <PlanBadge key={x.id} code={b.plan.code} name={b.plan.name} />
        : <span key={x.id} className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap ${x.id === "verified" ? "bg-verified-room text-verified-deep pl-1" : x.cls}`}>{x.id === "verified" ? <Seal size={16} /> : x.mark}{x.name}</span>)}
    </>
  );
}
