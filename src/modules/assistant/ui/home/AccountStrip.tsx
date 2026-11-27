// Home's head (Kirill's review, 2026-11-22: Home surfaces "account information"): the welcome, who you are acting as and on which plan, and
// whether your identity is checked. The four figures under it went (user 2026-11-25: "only need welcome back"); the credits left and the
// unread are Your Pantara's tiles, what is late is Needs you now's.
import Link from "next/link";
import { planBadgeClass } from "@/ui/PlanBadge";
import { ButtonLink } from "@/ui/prim";

export type Account = {
  first: string | null; company: string; role: string | null; plan: string | null;
  /** the person's identity check; undefined when it is not read (no company yet) */ identity?: "passed" | "started" | null;
  overdue: number; held: number; owed: { minor: bigint; currency: string }[]; score: number | null;
  credits: { left: number; monthly: number } | null; canPost: boolean; why?: string | null;
  /** the Studio and Market buttons; off for a fresh company, whose Start here tiles below carry the same doors with their figures */ doors?: boolean;
};

const IDENTITY = {
  passed: { text: "Identity checked", hue: "var(--color-verified)" },
  started: { text: "Identity under review", hue: "var(--color-gold)" },
  none: { text: "Identity not checked", hue: "var(--color-oink-2)" },
} as const;

export function AccountStrip({ a, children }: { a: Account; children?: React.ReactNode }) {
  const id = a.identity === undefined ? null : IDENTITY[a.identity ?? "none"];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid gap-2 min-w-0">
          <h1 className="arrive font-display font-[800] tracking-[-0.035em] leading-[1.02] text-oink" style={{ fontSize: "clamp(28px, 3.6vw, 46px)" }}>
            {a.first ? <>Welcome back, <span className="text-brand">{a.first}</span></> : <>Welcome back</>}
          </h1>
          <p className="arrive flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-oink-2" style={{ "--delay": "60ms" } as React.CSSProperties}>
            <b className="font-semibold text-oink">{a.company}</b>
            {a.role && <span>· {a.role}</span>}
            {/* the plan in its own scheme, as everywhere (Kirill 2026-11-27: "two clear colour schemes, one for House and one for Operator") */}
            {a.plan && <Link href="/premium" className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${planBadgeClass(a.plan.toLowerCase())}`}>{a.plan} plan</Link>}
            {/* a checked identity is a mark, its words on hover or focus (user 2026-11-26: "just put an icon there, and when hovered a tooltip
                identity checked with a tickmark"); the mark opens where the check is kept. Still to do, it stays a line that asks for it */}
            {id && (a.identity === "passed" ? (
              <Link href="/settings#verification" aria-label={id.text} className="group/id relative inline-grid place-items-center size-7 rounded-full bg-[color-mix(in_srgb,var(--color-verified)_20%,transparent)] text-verified-lit shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-verified)_45%,transparent)] outline-none focus-visible:ring-2 focus-visible:ring-oink">
                <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 5 6v5.5c0 4.3 2.9 7.9 7 9.5 4.1-1.6 7-5.2 7-9.5V6z" /><path d="m8.8 12.2 2.3 2.3 4.3-4.6" /></svg>
                <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 opacity-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-paper px-2.5 py-1.5 text-[12px] font-semibold text-ink shadow-[0_8px_24px_-10px_rgba(0,0,0,.5)] transition-[opacity,translate] duration-150 group-hover/id:opacity-100 group-hover/id:translate-y-0 group-focus-visible/id:opacity-100 group-focus-visible/id:translate-y-0 motion-reduce:transition-none">
                  <span className="grid place-items-center size-4 rounded-full bg-verified text-white"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" /></svg></span>
                  {id.text}
                </span>
              </Link>
            ) : (
              <Link href="/settings#verification" className="inline-flex items-center gap-1.5 text-[12.5px] underline underline-offset-2">{id.text}</Link>
            ))}
          </p>
        </div>
        {a.doors !== false && <div className="arrive flex gap-2.5 flex-wrap" style={{ "--delay": "120ms" } as React.CSSProperties}>
          {a.canPost && <ButtonLink href="/studio?new=1">Describe what you need</ButtonLink>}
          <ButtonLink href="/market" tone="quiet">Browse the market</ButtonLink>
        </div>}
      </div>
      {!a.canPost && a.why && <p className="text-[13px] text-oink-2 -mt-3">{a.why}</p>}
      {children}
    </div>
  );
}
