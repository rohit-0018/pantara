// Home's head (Kirill's review, 2026-11-22: Home surfaces "account information"): who you are acting as and on which plan, whether your
// identity is checked, then five figures that are doors: what is late, what is in your hands, what you are owed, your trust score and
// the credits left this month. It replaces the promise headline, the market-wide figures and the line of the member's own work.
import Link from "next/link";
import { ButtonLink } from "@/ui/prim";
import { CountUp } from "@/ui/CountUp";
import { CountFigure } from "@/ui/motion";
import { Money } from "@/ui/proto";

export type Account = {
  first: string | null; company: string; role: string | null; plan: string | null;
  /** the person's identity check; undefined when it is not read (no company yet) */ identity?: "passed" | "started" | null;
  overdue: number; held: number; owed: { minor: bigint; currency: string }[]; score: number | null;
  credits: { left: number; monthly: number } | null; canPost: boolean; why?: string | null;
};

function Stat({ href, label, children, sub, alarm, delay }: { href: string; label: string; children: React.ReactNode; sub?: React.ReactNode; alarm?: boolean; delay: number }) {
  return (
    <Link href={href} className="arrive group grid gap-1 content-start rounded-[16px] border px-4 py-3.5 min-w-0 transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--color-oink)_6%,transparent)] motion-reduce:transition-none"
      style={{ "--delay": `${delay}ms`, borderColor: alarm ? "color-mix(in srgb, var(--color-disputed) 70%, transparent)" : "var(--color-oline)" } as React.CSSProperties}>
      <span className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-oink-2">
        {alarm && <span aria-hidden className="live-ring size-2 rounded-full text-[var(--color-disputed)] bg-current" />}{label}
      </span>
      <span className="font-display font-[800] text-[30px] leading-none tracking-[-0.03em] text-oink whitespace-nowrap">{children}</span>
      {sub && <span className="text-[12px] text-oink-2 truncate">{sub}</span>}
    </Link>
  );
}

const IDENTITY = {
  passed: { text: "Identity checked", hue: "var(--color-verified)" },
  started: { text: "Identity under review", hue: "var(--color-gold)" },
  none: { text: "Identity not checked", hue: "var(--color-oink-2)" },
} as const;

export function AccountStrip({ a, children }: { a: Account; children?: React.ReactNode }) {
  const id = a.identity === undefined ? null : IDENTITY[a.identity ?? "none"];
  const owed = a.owed.filter((o) => o.minor > 0n);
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
            {a.plan && <Link href="/premium" className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_22%,transparent)] px-2.5 py-0.5 text-[12px] font-semibold text-oink hover:bg-[color-mix(in_srgb,var(--color-brand)_34%,transparent)]">{a.plan} plan</Link>}
            {id && (a.identity === "passed" ? (
              <span className="inline-flex items-center gap-1.5 text-[12.5px]"><span aria-hidden className="size-2 rounded-full" style={{ background: id.hue }} />{id.text}</span>
            ) : (
              <Link href="/settings#verification" className="inline-flex items-center gap-1.5 text-[12.5px] underline underline-offset-2"><span aria-hidden className="size-2 rounded-full" style={{ background: id.hue }} />{id.text}</Link>
            ))}
          </p>
        </div>
        <div className="arrive flex gap-2.5 flex-wrap" style={{ "--delay": "120ms" } as React.CSSProperties}>
          {a.canPost && <ButtonLink href="/studio?new=1">Describe what you need</ButtonLink>}
          <ButtonLink href="/market" tone="quiet">Browse the market</ButtonLink>
        </div>
      </div>
      {!a.canPost && a.why && <p className="text-[13px] text-oink-2 -mt-3">{a.why}</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <Stat href="/work" label="Late" alarm={a.overdue > 0} delay={160} sub={a.overdue > 0 ? "past their deadline" : "nothing past its deadline"}><CountUp to={a.overdue} /></Stat>
        <Stat href="/work?side=held" label="In your hands" delay={200} sub={a.held === 1 ? "job you hold" : "jobs you hold"}><CountUp to={a.held} /></Stat>
        <Stat href="/money" label="Owed to you" delay={240} sub={owed.length > 1 ? `and ${owed.length - 1} more currenc${owed.length === 2 ? "y" : "ies"}` : "delivered, not yet paid"}>
          {owed.length ? <Money minor={owed[0]!.minor} currency={owed[0]!.currency} size={30} weight={800} className="font-display" tone="var(--color-oink)" /> : "0"}
        </Stat>
        <Stat href="/record" label="Trust score" delay={280} sub={a.score === null ? "starts with your first confirmed job" : "out of 100"}>{a.score === null ? "New" : <CountUp to={a.score} />}</Stat>
        {a.credits && <Stat href="/premium#credits" label="Credits left" delay={320} sub={a.credits.monthly > 0 ? `of ${a.credits.monthly.toLocaleString("en-GB")} this month` : "for Pantara AI"}><CountFigure text={a.credits.left.toLocaleString("en-GB")} /></Stat>}
      </div>
      {children}
    </div>
  );
}
