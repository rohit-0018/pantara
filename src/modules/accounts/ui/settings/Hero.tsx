// The Settings band (revamp 2026-10-22): who you are, which company you act as and in what role, and what is left to set up, each step
// a button to the place that does it. It replaces the four account facts, which the Overview tiles below now say once. Plain anchors: a
// hash change is what moves the tab.
import { stateWord } from "@/ui/labels";
import { Icon } from "@/ui/icons";
import { IdentitySquare } from "@/ui/IdentitySquare";
import type { SetupStep } from "@/modules/accounts/setup";
import { SlimBand } from "./SlimBand";

export function Hero({ name, email, verified, initials, company, steps }: {
  name: string | null; email: string; verified: boolean; initials: string;
  company: { name: string; handle: string; role: string | null } | null;
  steps: SetupStep[];
}) {
  const done = steps.filter((s) => s.done).length;
  const left = steps.filter((s) => !s.done);
  return (
    <>
    <section id="settings-hero" aria-label="You" className="room-grain on-dark rounded-[40px] bg-brand-deep text-oink px-6 py-7 md:px-10 md:py-8 grid gap-6 xl:gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center" style={{ backgroundImage: "radial-gradient(60% 90% at 100% 0%, color-mix(in oklab, var(--color-brand) 22%, transparent), transparent 70%)" }}>
      <div className="flex gap-5 md:gap-6 items-center min-w-0">
        <span aria-hidden className="grid place-items-center shrink-0 size-[64px] md:size-[88px] rounded-[20px] md:rounded-[26px] bg-brand text-brand-deep font-display font-[800] text-[26px] md:text-[34px] tracking-[-0.03em]">{initials}</span>
        <div className="grid gap-2.5 min-w-0">
          <h1 className="font-display font-[800] text-[22px] sm:text-[30px] md:text-[44px] tracking-[-0.035em] leading-[0.95] [overflow-wrap:anywhere]"><span className="sr-only">Settings: </span>{name ?? email}</h1>
          <div className="flex items-center gap-2.5 flex-wrap text-[14px] text-oink-2 min-w-0">
            {name && <span className="truncate">{email}</span>}
            {verified
              ? <span className="inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-full text-[12px] font-bold bg-[rgba(18,183,106,0.18)] text-verdigris-lit"><Icon name="check" size={12} />Email confirmed</span>
              : <a href="/verify" className="inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold bg-brand text-brand-deep">Confirm your email</a>}
          </div>
          <a href="#companies" className="justify-self-start inline-flex items-center gap-2.5 min-h-10 pl-1.5 pr-2 rounded-[14px] bg-brand-deep2 text-[13.5px] hover:bg-oline max-w-full">
            {company ? <><IdentitySquare handle={company.handle} size={28} /><span className="truncate">Acting as <b>{company.name}</b> <span className="text-oink-2">@{company.handle}</span>{company.role && ` · ${stateWord("role", company.role)}`}</span></>
              : <span className="pl-2 text-oink-2">No company yet</span>}
            <span className="shrink-0 inline-flex items-center h-7 px-2.5 rounded-[10px] bg-oline font-semibold text-[12.5px]">{company ? "Switch" : "Companies"}</span>
          </a>
        </div>
      </div>

      <div className="rounded-[28px] bg-brand-deep2 px-5 py-4 md:px-6 md:py-5 grid gap-3 min-w-0" style={{ boxShadow: "inset 0 0 0 1px var(--color-oline), inset 0 4px 0 var(--color-brand)" }}>
        <div className="flex justify-between items-baseline gap-3">
          <h2 className="text-[15px] font-bold">{left.length ? "Finish setting up" : "All set up"}</h2>
          <span className="text-[13px] text-oink-2"><b className="font-display font-[800] text-[22px] text-oink tracking-[-0.03em]">{done}</b> of {steps.length} done</span>
        </div>
        <div aria-hidden className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s, i) => <span key={s.key} className={`h-1.5 rounded-full ${i < done ? "bg-brand" : "bg-oline"}`} />)}
        </div>
        <ul className="grid sm:grid-cols-2 gap-x-5">
          {/* what is left first, so the first button is the next thing to do */}
          {[...left, ...steps.filter((s) => s.done)].map((s) => (
            <li key={s.key} className={`flex items-center gap-3 min-h-10 text-[14px] ${s.done ? "text-oink-2" : "justify-between"}`}>
              {s.done ? <><Icon name="check" size={16} className="text-verdigris-lit shrink-0" />{s.label}</> : <>
                <span>{s.label}</span>
                <a href={s.href} className={`shrink-0 inline-flex items-center h-8 px-3 rounded-full text-[13px] ${s === left[0] ? "bg-brand text-brand-deep font-bold" : "border border-oink-3 font-semibold"}`}>{s.act}<span className="sr-only">: {s.label.toLowerCase()}</span></a>
              </>}
            </li>
          ))}
        </ul>
      </div>
    </section>
    <SlimBand watch="settings-hero" name={name ?? email} initials={initials} company={company ? { name: company.name, role: company.role } : null} done={done} total={steps.length}
      next={left[0] ? { label: left[0].label, act: left[0].act, href: left[0].href } : null} />
    </>
  );
}
