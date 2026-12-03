// Home's head (Kirill's review, 2026-11-22: Home surfaces "account information"): the welcome, who you are acting as and on which plan, and
// whether your identity is checked. The four figures under it went (user 2026-11-25: "only need welcome back"); the credits left and the
// unread are Your Pantara's tiles, what is late is Needs you now's. The identity line is four pills of one height, each said in words
// (client 2026-11-30: "identity, not good"; the user picked option 1 of three on /demos): the company with its mark, the role, the plan in
// its own colours and the identity check.
import Link from "next/link";
import { planBadgeClass } from "@/ui/PlanBadge";
import { ButtonLink } from "@/ui/prim";
import { Icon, type IconName } from "@/ui/icons";
import { CompanyMark } from "@/ui/CompanyMark";

export type Account = {
  first: string | null; company: string; role: string | null; plan: string | null;
  /** the company's handle, for its mark in the company pill, and the plan's code, for the plan pill's colours and icon */ handle?: string | null; planCode?: string | null;
  /** the person's identity check; undefined when it is not read (no company yet) */ identity?: "passed" | "started" | null;
  overdue: number; held: number; owed: { minor: bigint; currency: string }[]; score: number | null;
  credits: { left: number; monthly: number } | null; canPost: boolean; why?: string | null;
  /** the Studio and Market buttons; off for a fresh company, whose Start here tiles below carry the same doors with their figures */ doors?: boolean;
};

/** An identity card (user 2026-12-01: "use a different icon" than the shield): a face and two lines on a card. */
const ID_CARD = <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="3" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16c.6-1.5 1.7-2.2 3-2.2s2.4.7 3 2.2M14.5 10h4M14.5 13.5h3" /></svg>;
/** The identity check in words, each in its own colours on the dark head; every one opens where the check is kept. */
const IDENTITY = {
  passed: { text: "Identity checked", cls: "text-verified-lit", room: "color-mix(in srgb, var(--color-verified) 20%, transparent)", ring: "color-mix(in srgb, var(--color-verified) 45%, transparent)" },
  started: { text: "Identity under review", cls: "text-gold-lit", room: "color-mix(in srgb, var(--color-gold) 22%, transparent)", ring: "color-mix(in srgb, var(--color-gold) 45%, transparent)" },
  none: { text: "Check your identity", cls: "text-oink", room: "rgb(255 255 255 / 0.06)", ring: "var(--color-oline)" },
} as const;
const PLAN_ICON: Record<string, IconName> = { house: "crown", operator: "bolt" };
const PILL = "inline-flex items-center gap-2 h-9 rounded-full text-[13.5px] font-semibold";

export function AccountStrip({ a, children }: { a: Account; children?: React.ReactNode }) {
  const id = a.identity === undefined ? null : IDENTITY[a.identity ?? "none"];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid gap-2 min-w-0">
          <h1 className="arrive font-display font-[800] tracking-[-0.035em] leading-[1.02] text-oink" style={{ fontSize: "clamp(28px, 3.6vw, 46px)" }}>
            {a.first ? <>Welcome back, <span className="text-brand">{a.first}</span></> : <>Welcome back</>}
          </h1>
          <div className="arrive flex flex-wrap items-center gap-2" style={{ "--delay": "60ms" } as React.CSSProperties}>
            <span className={`${PILL} pl-1.5 pr-4 bg-white/[0.07] text-oink shadow-[inset_0_0_0_1px_var(--color-oline)]`}>{a.handle && <CompanyMark handle={a.handle} size={26} />}{a.company}</span>
            {a.role && <span className={`${PILL} px-3.5 text-oink-2 shadow-[inset_0_0_0_1px_var(--color-oline)]`}><Icon name="you" size={15} />{a.role}</span>}
            {/* the plan in its own scheme, as everywhere (Kirill 2026-11-27: "two clear colour schemes, one for House and one for Operator") */}
            {a.plan && <Link href="/premium" className={`${PILL} px-3.5 ${planBadgeClass(a.planCode ?? a.plan.toLowerCase())}`}><Icon name={PLAN_ICON[a.planCode ?? a.plan.toLowerCase()] ?? "sprout"} size={14} />{a.plan}</Link>}
            {id && <Link href="/settings#verification" className={`${PILL} px-3.5 ${id.cls} outline-none focus-visible:ring-2 focus-visible:ring-oink`} style={{ background: id.room, boxShadow: `inset 0 0 0 1px ${id.ring}` }}>{ID_CARD}{id.text}</Link>}
          </div>
        </div>
        {/* the doors as flat pills on the dark head (Kirill 2026-12-03: "highlight of this is bad, use the consistent one"): the colour turns
            on hover, no lifted shadow and no move (home-depth.css .acct-doors) */}
        {a.doors !== false && <div className="acct-doors arrive flex gap-2.5 flex-wrap" style={{ "--delay": "120ms" } as React.CSSProperties}>
          {a.canPost && <ButtonLink href="/studio?new=1">Describe what you need</ButtonLink>}
          <ButtonLink href="/market" tone="quiet">Browse the market</ButtonLink>
        </div>}
      </div>
      {!a.canPost && a.why && <p className="text-[13px] text-oink-2 -mt-3">{a.why}</p>}
      {children}
    </div>
  );
}
