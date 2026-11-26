// The Settings head (2026-11-25, flat as the house's other heads: no dark room, user "edit this"): who you are and whether your email is
// confirmed, the company you act as with its switch, then what is left to set up as one rectangle cut by hairlines, each step a button to
// the place that does it. Plain anchors: a hash change is what moves the tab.
import { stateWord } from "@/ui/labels";
import { Icon } from "@/ui/icons";
import { IdentitySquare } from "@/ui/IdentitySquare";
import type { SetupStep } from "@/modules/accounts/setup";
import { SlimBand } from "./SlimBand";
import "./hero.css";

export function Hero({ name, email, verified, initials, company, steps }: {
  name: string | null; email: string; verified: boolean; initials: string;
  company: { name: string; handle: string; role: string | null } | null;
  steps: SetupStep[];
}) {
  const done = steps.filter((s) => s.done).length;
  const left = steps.filter((s) => !s.done);
  // what is left first, so the first button is the next thing to do
  const ordered = [...left, ...steps.filter((s) => s.done)];
  return (
    <>
    <header id="settings-hero" aria-label="You" className="arrive grid gap-6 pb-6 border-b border-line">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="flex gap-4 md:gap-5 items-center min-w-0">
          <span aria-hidden className="grid place-items-center shrink-0 size-[60px] md:size-[72px] rounded-[18px] md:rounded-[22px] bg-brand text-[#1b1420] font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.03em]">{initials}</span>
          <div className="grid gap-2 min-w-0">
            <h1 className="font-display font-[800] text-[28px] md:text-[42px] tracking-[-0.04em] leading-[0.95] text-ink [overflow-wrap:anywhere] [text-wrap:balance]"><span className="sr-only">Settings: </span>{name ?? email}</h1>
            <div className="flex items-center gap-2.5 flex-wrap text-[13.5px] text-ink-2 min-w-0">
              {name && <span className="truncate">{email}</span>}
              {verified
                ? <span className="inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-full text-[12px] font-semibold bg-verified-room text-verified-deep"><Icon name="check" size={12} />Email confirmed</span>
                : <a href="/verify" className="inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-semibold bg-brand text-[#1b1420] transition-colors hover:bg-brand-lo">Confirm your email</a>}
            </div>
          </div>
        </div>
        <a href="#companies" className="sh-acting inline-flex items-center gap-2.5 min-h-11 pl-1.5 pr-1.5 rounded-[14px] bg-surface shadow-[inset_0_0_0_1.5px_var(--color-line)] text-[13.5px] text-ink-2 max-w-full">
          {company ? <><IdentitySquare handle={company.handle} size={30} /><span className="truncate">Acting as <b className="font-semibold text-ink">{company.name}</b> @{company.handle}{company.role && ` · ${stateWord("role", company.role)}`}</span></>
            : <span className="pl-2">No company yet</span>}
          <span className="shrink-0 inline-flex items-center h-8 px-3 rounded-[10px] bg-sunk font-semibold text-[12.5px] text-ink">{company ? "Switch" : "Companies"}</span>
        </a>
      </div>

      <section aria-labelledby="setup-h" className="grid gap-px rounded-[20px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        <div className="grid gap-3 bg-surface px-4 py-4 md:px-5">
          <div className="flex justify-between items-baseline gap-3">
            <h2 id="setup-h" className="text-[15px] font-semibold text-ink">{left.length ? "Finish setting up" : "All set up"}</h2>
            <span className="text-[13px] text-ink-3"><b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink">{done}</b> of {steps.length} done</span>
          </div>
          <div aria-hidden className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => <span key={s.key} className={`sh-seg ${i < done ? "sh-seg-done" : ""}`} style={{ "--i": i } as React.CSSProperties} />)}
          </div>
        </div>
        <ul className="grid gap-px md:grid-cols-2">
          {ordered.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-3 min-h-14 bg-surface px-4 py-2.5 md:px-5 text-[14px]">
              <span className={`flex items-center gap-3 min-w-0 ${s.done ? "text-ink-3" : "text-ink"}`}>
                {s.done
                  ? <span aria-hidden className="sh-mark sh-mark-done"><Icon name="check" size={11} /></span>
                  : <span aria-hidden className="sh-mark sh-mark-todo" />}
                <span className="truncate">{s.label}</span>
                {s.done && <span className="sr-only">: done</span>}
              </span>
              {!s.done && (
                <a href={s.href} className={`shrink-0 inline-flex items-center h-8 px-3 rounded-full text-[13px] font-semibold transition-colors ${s === left[0] ? "bg-brand text-[#1b1420] hover:bg-brand-lo" : "text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-sunk"}`}>{s.act}<span className="sr-only">: {s.label.toLowerCase()}</span></a>
              )}
            </li>
          ))}
          {ordered.length % 2 === 1 && <li aria-hidden className="hidden md:block bg-surface" />}
        </ul>
      </section>
    </header>
    <SlimBand watch="settings-hero" name={name ?? email} initials={initials} company={company ? { name: company.name, role: company.role } : null} done={done} total={steps.length}
      next={left[0] ? { label: left[0].label, act: left[0].act, href: left[0].href } : null} />
    </>
  );
}
