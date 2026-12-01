// Signing in as a split screen (the user, 2026-12-01: "you can pretty much do something like FX Cloning", "but using the existing
// Pantara UI"): on the left the way in alone on the paper, Pantara's name and the way back to the site above it, a switch between signing
// in and joining, the heading, the form and the other doors, the house's own pages at the foot; on the right, on a wide screen, the ink
// room saying what Pantara is in a line, one job shown going from held to paid (an example, said to be one), and three promises. The
// frame's own bar gives way to it on this page (entry.css). The form and its words are the page's own, passed in.
import Link from "next/link";
import { Mark } from "@/ui/Mark";
import { Icon, type IconName } from "@/ui/icons";
import { ThemeSwitch } from "@/ui/ThemeSwitch";
import "./entry.css";

const TICK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-[12px]"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;
const PROMISES: { icon: IconName; title: string; line: string }[] = [
  { icon: "lock", title: "The money waits until it is done", line: "Paid into a hold and released only when both sides tick the work done." },
  { icon: "checklist", title: "Nobody writes their own record", line: "Every line on a record is a job the other side confirmed." },
  { icon: "chart", title: "Prices from work that settled", line: "What a field's work settled at here, never a guess." },
];
/** the example job, from posted to paid: what each moment says, and what it comes to */
const STEPS: [string, string][] = [["Posted by Dev Co, taken by Halide Audits", "£6,500 held"], ["Delivered, and both sides ticked it", "Both ticked"], ["Paid, and a line on both records", "£6,500 paid"]];

export function EnterSplit({ night, title, lead, joinHref, children, foot }: {
  night: boolean; title: string; lead?: React.ReactNode; /** Create account, carrying where the visitor was going */ joinHref: string;
  children: React.ReactNode; foot?: React.ReactNode;
}) {
  return (
    <div className="en-split">
      <div className="en-side">
        <div className="flex items-center justify-between gap-4">
          <Link href="/welcome" className="mark-loop inline-flex items-center gap-2.5 font-display font-[800] text-[18px] tracking-[-0.03em] text-ink"><Mark size={30} />Pantara</Link>
          <div className="flex items-center gap-3">
            <Link href="/welcome" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink"><Icon name="chevron" size={14} className="rotate-180" />Back to the site</Link>
            <ThemeSwitch night={night} />
          </div>
        </div>
        <div className="grid content-center py-10">
          <section className="entry en-in w-full max-w-[420px] mx-auto grid gap-6">
            <nav aria-label="Sign in or join" className="en-tabs">
              <span aria-current="page">Sign in</span>
              <Link href={joinHref}>Create account</Link>
            </nav>
            <header className="grid gap-2.5">
              <h1 className="font-display font-[800] text-[38px] md:text-[44px] tracking-[-0.04em] leading-[0.98] text-ink">{title}</h1>
              {lead && <p className="text-[15px] leading-[1.55] text-ink-2 max-w-[44ch]">{lead}</p>}
            </header>
            {children}
            {foot && <div className="grid gap-2 justify-items-start text-[13.5px] text-ink-2">{foot}</div>}
          </section>
        </div>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-ink-3">
          <Link href="/help" className="hover:text-ink">Help</Link>
          <Link href="/promises" className="hover:text-ink">Terms</Link>
          <span>© {new Date().getFullYear()} Pantara</span>
        </p>
      </div>
      <section aria-label="What Pantara is" className="en-pitch">
        <div className="grid gap-8 w-full max-w-[520px]">
          <div className="grid gap-4">
            <h2 className="font-display font-[800] text-[clamp(32px,3.2vw,46px)] tracking-[-0.04em] leading-[1.02] text-oink text-balance"><span className="block">Say what you need.</span><span className="block">The money waits until it is done.</span></h2>
            <p className="text-[15.5px] leading-[1.55] text-oink-2 max-w-[46ch]">Pantara AI turns a sentence into priced jobs and makes some of them itself; people and companies take the rest, and the money is held until both sides tick the work done.</p>
          </div>
          <div className="en-example grid">
            <div className="flex items-start justify-between gap-4 pb-4">
              <div className="grid gap-1 min-w-0">
                <span className="text-[12.5px] font-semibold text-ink-3">Security &amp; Audit</span>
                <span className="text-[16px] font-semibold text-ink">Audit the token contract</span>
              </div>
              <b className="font-display font-[800] text-[22px] tracking-[-0.03em] text-ink shrink-0">£6,500</b>
            </div>
            {STEPS.map(([what, says], i) => (
              <div key={what} className="en-row flex items-center justify-between gap-4 py-3 border-t border-line" style={{ "--i": i } as React.CSSProperties}>
                <span className="flex items-center gap-2.5 text-[13.5px] text-ink-2 min-w-0"><span aria-hidden className="en-tick grid place-items-center size-[22px] shrink-0 rounded-full bg-verified text-white">{TICK}</span>{what}</span>
                <b className={`text-[13.5px] font-semibold shrink-0 ${i === 2 ? "text-verified-deep" : "text-ink"}`}>{says}</b>
              </div>
            ))}
            <p className="pt-3 text-[12px] text-ink-3">An example. The money moves only when both sides tick the job done; if they disagree, a person decides.</p>
          </div>
          <ul className="en-promises grid grid-cols-3 gap-5">
            {PROMISES.map((p, i) => (
              <li key={p.title} className="grid gap-2 content-start" style={{ "--i": i } as React.CSSProperties}>
                <span aria-hidden className="en-icon grid place-items-center size-9 rounded-[11px] bg-white/10 text-oink"><Icon name={p.icon} size={17} /></span>
                <b className="text-[13.5px] font-semibold leading-[1.3] text-oink">{p.title}</b>
                <span className="text-[12.5px] leading-[1.45] text-oink-2">{p.line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
